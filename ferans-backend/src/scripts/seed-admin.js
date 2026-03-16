require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const config = require('../config/config');
const { User } = require('../models');

const adminEmail = process.env.ADMIN_EMAIL || 'admin@ferans.com';
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin1234';
const adminName = process.env.ADMIN_NAME || 'Ferans Admin';

const seedAdmin = async () => {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);

    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      existing.name = adminName;
      existing.role = 'admin';
      existing.password = adminPassword;
      await existing.save();
      console.log(`✅ Admin actualizado: ${adminEmail}`);
    } else {
      await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isEmailVerified: true,
      });
      console.log(`✅ Admin creado: ${adminEmail}`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seed-admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
