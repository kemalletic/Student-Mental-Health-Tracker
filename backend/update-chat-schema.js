const sequelize = require('./config/database');
const Chat = require('./models/Chat');

async function updateChatSchema() {
    try {
        console.log('🔄 Updating Chat model schema...');
        
        // Sync the database to add new columns
        await sequelize.sync({ alter: true });
        
        console.log('✅ Chat schema updated successfully');
        console.log('📊 New fields added:');
        console.log('  - status: ENUM(sending, sent, delivered, read, failed)');
        console.log('  - readAt: DATE (nullable)');
        console.log('  - deliveredAt: DATE (nullable)');
        
        // Test the updated model
        const testMessage = await Chat.findOne();
        if (testMessage) {
            console.log('✅ Test query successful - schema is working');
        }
        
    } catch (error) {
        console.error('❌ Error updating chat schema:', error);
    } finally {
        await sequelize.close();
    }
}

updateChatSchema();
