const mongoose = require('mongoose');
require('dotenv').config();

async function check() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const count = await mongoose.connection.collection('documents').countDocuments({ 
            extracted_text: { $exists: true, $ne: '' } 
        });
        console.log(`Documents with non-empty text: ${count}`);
        
        const total = await mongoose.connection.collection('documents').countDocuments({});
        console.log(`Total documents: ${total}`);

        const distinctDepts = await mongoose.connection.collection('documents').distinct('department');
        console.log(`Distinct Departments: ${distinctDepts.join(', ')}`);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
check();
