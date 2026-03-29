const axios = require('axios');

async function testLogin() {
    try {
        const response = await axios.post('http://localhost:5000/auth/token', {
            username: 'admin@example.com',
            password: 'admin123'
        });
        console.log("Success:", response.data);
    } catch (error) {
        if (error.response) {
            console.error("HTTP Status:", error.response.status);
            console.error("Response Data:", error.response.data);
        } else {
            console.error("Network Error:", error.message);
        }
    }
}

testLogin();
