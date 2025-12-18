const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = 'mongodb+srv://seoamaravathisoftware:V4XPLoIYUW4tDTWy@photoartstudio54.viveb.mongodb.net/manak_db?retryWrites=true&w=majority';

async function resetDb() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('MongoDB Connected');

        const result = await User.deleteMany({});
        console.log(`Deleted ${result.deletedCount} users.`);

        await mongoose.connection.close();
        console.log('Connection closed');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

resetDb();
