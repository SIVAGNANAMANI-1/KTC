import fs from 'fs';
import path from 'path';

function parseFirestoreDocument(doc) {
    const fields = doc.fields;
    if (!fields || !fields.items) return [];
    
    const items = fields.items.arrayValue.values || [];
    return items.map(item => {
        const studentFields = item.mapValue.fields;
        const student = {};
        for (const key in studentFields) {
            const val = studentFields[key];
            if (val.stringValue !== undefined) student[key] = val.stringValue;
            else if (val.booleanValue !== undefined) student[key] = val.booleanValue;
            else if (val.integerValue !== undefined) student[key] = Number(val.integerValue);
            else if (val.doubleValue !== undefined) student[key] = Number(val.doubleValue);
        }
        return student;
    });
}

export async function handler(event, context) {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const { studentId, pdfBase64, reportMonth, reportYear, studentName, phoneNumber } = JSON.parse(event.body);

        if (!studentId || !pdfBase64) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: "Missing required parameters." })
            };
        }

        let phone = phoneNumber ? phoneNumber.replace(/\D/g, '') : '';
        let student = null;

        if (!phone || !studentName) {
            // Fetch Student database from Firestore REST API using frontend API configs as fallback
            const apiKey = process.env.VITE_FIREBASE_API_KEY;
            const projectId = process.env.VITE_FIREBASE_PROJECT_ID;

            if (!apiKey || !projectId) {
                return {
                    statusCode: 500,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ error: "Firebase configurations are missing on the server." })
                };
            }

            const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/tuition_data/students?key=${apiKey}`;
            const firestoreRes = await fetch(firestoreUrl);
            
            if (!firestoreRes.ok) {
                console.error("Failed to retrieve student records from Firestore REST API:", firestoreRes.status);
                return {
                    statusCode: 500,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ error: "Unable to retrieve student records from database." })
                };
            }

            const firestoreData = await firestoreRes.json();
            const students = parseFirestoreDocument(firestoreData);
            student = students.find(s => s.id === studentId);

            if (!student) {
                return {
                    statusCode: 404,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ error: "Student does not exist in the database." })
                };
            }

            if (!phone) {
                phone = student.phone ? student.phone.replace(/\D/g, '') : '';
            }
        }

        const name = studentName || (student ? student.name : 'Student');

        if (!phone) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: "Student does not have a registered WhatsApp number." })
            };
        }

        // Normalize phone number (e.g. adding 91 prefix for 10-digit Indian numbers)
        let normalizedPhone = phone;
        if (phone.length === 10) {
            normalizedPhone = '91' + phone;
        }

        if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: "Invalid WhatsApp number format: " + normalizedPhone })
            };
        }

        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        const label = reportMonth === 'all' ? `${reportYear}` : `${monthNames[Number(reportMonth) - 1]} ${reportYear}`;
        const shareMsgText = `Progress report for ${name} for ${label}`;
        
        const sanitizedLabel = label.replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `${name.replace(/[^a-zA-Z0-9]/g, '_')}_progress_${sanitizedLabel}.pdf`;

        // WhatsApp credentials
        const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
        const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
        const mockMode = process.env.WHATSAPP_MOCK_MODE === 'true';

        const buffer = Buffer.from(pdfBase64, 'base64');

        // Check for missing credentials
        if (!accessToken || !phoneNumberId) {
            if (mockMode) {
                console.log(`[WhatsApp Dev Mock] Sending document to ${normalizedPhone}:`);
                console.log(`- Filename: ${filename}`);
                console.log(`- Message: "${shareMsgText}"`);
                
                try {
                    const localDir = path.join(process.cwd(), 'dist');
                    if (!fs.existsSync(localDir)) {
                        fs.mkdirSync(localDir, { recursive: true });
                    }
                    const localPath = path.join(localDir, 'mock_progress_report.pdf');
                    fs.writeFileSync(localPath, buffer);
                    
                    return {
                        statusCode: 200,
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            success: true, 
                            mocked: true,
                            message: `[Mock Mode] Report PDF generated and saved to dist/mock_progress_report.pdf.`
                        })
                    };
                } catch (fsError) {
                    console.error("Failed to write mock PDF:", fsError);
                }
            }

            return {
                statusCode: 500,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    error: "WhatsApp sending is not configured. Please configure the WhatsApp Business Cloud API credentials on the server." 
                })
            };
        }

        // WhatsApp Business Cloud API Execution
        // Step 1: Upload the PDF file to WhatsApp Media API
        const boundary = "----WebKitFormBoundary7MA4YWxkTrZu0gW";
        const parts = [
            `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n`,
            buffer,
            `\r\n--${boundary}\r\nContent-Disposition: form-data; name="messaging_product"\r\n\r\nwhatsapp\r\n--${boundary}--\r\n`
        ];

        const bodyBuffer = Buffer.concat(parts.map(p => typeof p === 'string' ? Buffer.from(p) : p));

        const uploadResponse = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/media`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': `multipart/form-data; boundary=${boundary}`
            },
            body: bodyBuffer
        });

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadData.id) {
            console.error("WhatsApp Media Upload Error:", uploadData);
            return {
                statusCode: 502,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: "Failed to upload progress report to WhatsApp media servers.", details: uploadData })
            };
        }

        const mediaId = uploadData.id;

        // Step 2: Send Document message via WhatsApp Send Message API
        const messageResponse = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: normalizedPhone,
                type: "document",
                document: {
                    id: mediaId,
                    filename: filename,
                    caption: shareMsgText
                }
            })
        });

        const messageData = await messageResponse.json();

        if (!messageResponse.ok) {
            console.error("WhatsApp Send Message Error:", messageData);
            return {
                statusCode: 502,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: "Unable to send the progress report through WhatsApp. Please check the WhatsApp Business API configuration.", details: messageData })
            };
        }

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ success: true, message_id: messageData.messages?.[0]?.id })
        };

    } catch (err) {
        console.error("Backend Handler Error:", err);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: "An internal server error occurred." })
        };
    }
}
