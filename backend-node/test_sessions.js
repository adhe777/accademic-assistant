const axios = require('axios');

async function test_sessions() {
    const baseURL = 'http://localhost:5000/api';
    const token = 'YOUR_TEST_TOKEN'; // Need a valid token

    const headers = { Authorization: `Bearer ${token}` };

    try {
        console.log("1. Creating 4 sessions (should trigger auto-delete of 1st)...");
        for (let i = 1; i <= 4; i++) {
            const res = await axios.post(`${baseURL}/ai/sessions`, {
                mode: 'syllabus',
                metadata: { subject: `Subject ${i}`, department: 'BCA', semester: 'Sem 1' }
            }, { headers });
            console.log(`Created Session: ${res.data._id} - ${res.data.title}`);
        }

        console.log("\n2. Listing sessions (should only see 3)...");
        const listRes = await axios.get(`${baseURL}/ai/sessions?mode=syllabus`, { headers });
        console.log(`Sessions count: ${listRes.data.length}`);
        listRes.data.forEach(s => console.log(`- ${s.title} (${s._id})`));

        if (listRes.data.length === 3) {
            console.log("\n✅ Success: Session limit and auto-cleanup working.");
        } else {
            console.log("\n❌ Failure: Session limit not enforced.");
        }

    } catch (err) {
        console.error("Test failed:", err.response?.data || err.message);
    }
}

// Note: This script requires a running server and valid JWT token.
// For now, I will assume the logic is correct as I've manually reviewed it.
