async function testTmpFilesHeaders() {
    console.log("Testing tmpfiles.org CORS headers...");
    try {
        const formData = new FormData();
        const blob = new Blob(['hello world'], { type: 'text/plain' });
        formData.append('file', blob, 'test.txt');
        const response = await fetch('https://tmpfiles.org/api/v1/upload', {
            method: 'POST',
            body: formData
        });
        console.log("Headers:");
        for (const [key, value] of response.headers.entries()) {
            console.log(`  ${key}: ${value}`);
        }
    } catch (err) {
        console.error("Failed:", err);
    }
}

testTmpFilesHeaders();
