const axios = require('axios');

async function test() {
    try {
        const res = await axios.get('http://localhost:5050/api/management/courses');
        console.log("Courses found:", res.data.map(c => c.course_name));
        
        if (res.data.length > 0) {
            const firstCourse = res.data[0].course_name;
            console.log(`Testing semesters for: "${firstCourse}"`);
            const semsRes = await axios.get(`http://localhost:5050/api/management/courses/name/${encodeURIComponent(firstCourse)}/semesters`);
            console.log("Semesters:", semsRes.data);
        }
    } catch (err) {
        console.error("Error:", err.message);
    }
}

test();
