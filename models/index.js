const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

// Load config for DB credentials
let config = { MySQL: {} };
try {
    const configPath = path.join(__dirname, '../config.yml');
    if (fs.existsSync(configPath)) {
        config = yaml.load(fs.readFileSync(configPath, 'utf8'));
    }
} catch (e) {
    // Silent fail, use process.env or defaults
}

// Environment Variable Priority
config.MySQL.Host = process.env.DB_HOST || config.MySQL.Host || 'localhost';
config.MySQL.Port = process.env.DB_PORT || config.MySQL.Port || 3306;
config.MySQL.User = process.env.DB_USER || config.MySQL.User || 'root';
config.MySQL.Password = process.env.DB_PASS || config.MySQL.Password || '';
config.MySQL.Database = process.env.DB_NAME || config.MySQL.Database || 'discord_bot';
config.MySQL.URI = process.env.DATABASE_URL || config.MySQL.URI;

let sequelize;

if (config.MySQL.URI) {
    sequelize = new Sequelize(config.MySQL.URI, {
        dialect: 'mysql',
        logging: false
    });
} else {
    // Basic Connector Style
    sequelize = new Sequelize(config.MySQL.Database, config.MySQL.User, config.MySQL.Password, {
        host: config.MySQL.Host || 'localhost',
        port: parseInt(config.MySQL.Port || 3306),
        dialect: 'mysql',
        logging: false,
        dialectOptions: {
            connectTimeout: 60000
        }
    });
}

const db = {};

// Import all models in this directory
fs.readdirSync(__dirname)
    .filter(file => file !== 'index.js' && file.endsWith('.js'))
    .forEach(file => {
        try {
            const modelFactory = require(path.join(__dirname, file));
            if (typeof modelFactory !== 'function') {
                console.error(`[MODEL ERROR] ${file} does not export a function! It exports: ${typeof modelFactory}. Please ensure it uses: module.exports = (sequelize, DataTypes) => { ... }`);
                return;
            }
            const model = modelFactory(sequelize, Sequelize.DataTypes);
            db[model.name] = model;
        } catch (err) {
            console.error(`[MODEL ERROR] Failed to load model from ${file}:`, err.message);
        }
    });

// Associations
Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
