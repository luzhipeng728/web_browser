const sqlite3 = require('sqlite3').verbose();
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const dbPath = path.join(__dirname, '../data/db/database.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: dbPath,
  logging: false
});

const Profile = sequelize.define('Profile', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  userAgent: {
    type: DataTypes.STRING,
    allowNull: true
  },
  osType: {
    type: DataTypes.ENUM('windows', 'macos', 'linux'),
    defaultValue: 'windows'
  },
  proxy: {
    type: DataTypes.STRING, // format: protocol://user:pass@host:port
    allowNull: true
  },
  windowSize: {
    type: DataTypes.STRING,
    defaultValue: '1920,1080'
  },
  port: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true
  },
  // Advanced fingerprint fields
  platform: {
    type: DataTypes.STRING,
    allowNull: true
  },
  vendor: {
    type: DataTypes.STRING,
    allowNull: true
  },
  renderer: {
    type: DataTypes.STRING,
    allowNull: true
  },
  hardwareConcurrency: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  deviceMemory: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  canvasNoise: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  webglNoise: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  audioNoise: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  timezone: {
    type: DataTypes.STRING,
    allowNull: true
  },
  languages: {
    type: DataTypes.STRING,
    allowNull: true
  },
  fonts: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  screenResolution: {
    type: DataTypes.STRING,
    allowNull: true
  }
});

const ActiveContainer = sequelize.define('ActiveContainer', {
  containerId: {
    type: DataTypes.STRING,
    primaryKey: true
  },
  profileId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  port: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
});

// Relationships
Profile.hasOne(ActiveContainer, { foreignKey: 'profileId' });
ActiveContainer.belongsTo(Profile, { foreignKey: 'profileId' });

const initDb = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Database connected and synced.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
};

module.exports = { sequelize, Profile, ActiveContainer, initDb };
