const { generateId, run, getOne, getAll } = require('../database/helpers');

class ConversationService {
  createConversation(title, userId = 'default-user') {
    try {
      const id = generateId();
      const now = new Date().toISOString();
      run(
        `INSERT INTO conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
        [id, userId, title, now, now]
      );
      return { id, user_id: userId, title, created_at: now };
    } catch (err) {
      return null;
    }
  }

  getConversation(id, userId = 'default-user') {
    try {
      return getOne(`SELECT * FROM conversations WHERE id = ? AND user_id = ?`, [id, userId]);
    } catch (err) {
      return null;
    }
  }

  listConversations(userId = 'default-user', limit = 30) {
    try {
      return getAll(
        `SELECT c.*, COUNT(m.id) as message_count 
         FROM conversations c 
         LEFT JOIN messages m ON c.id = m.conversation_id 
         WHERE c.user_id = ?
         GROUP BY c.id 
         ORDER BY c.updated_at DESC 
         LIMIT ?`,
        [userId, limit]
      );
    } catch (err) {
      return [];
    }
  }

  deleteConversation(id, userId = 'default-user') {
    try {
      const conv = this.getConversation(id, userId);
      if (!conv) return false;
      run(`DELETE FROM messages WHERE conversation_id = ?`, [id]);
      run(`DELETE FROM conversations WHERE id = ? AND user_id = ?`, [id, userId]);
      return true;
    } catch (err) {
      return false;
    }
  }

  addMessage(conversationId, role, content, provider, model, userId = 'default-user') {
    try {
      const conv = this.getConversation(conversationId, userId);
      if (!conv) return null;

      const id = generateId();
      const now = new Date().toISOString();
      run(
        `INSERT INTO messages (id, conversation_id, role, content, provider, model, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, conversationId, role, content, provider || null, model || null, now]
      );
      run(`UPDATE conversations SET updated_at = ? WHERE id = ?`, [now, conversationId]);
      return { id, conversation_id: conversationId, role, content, created_at: now };
    } catch (err) {
      return null;
    }
  }

  getMessages(conversationId, userId = 'default-user', limit = 50) {
    try {
      const conv = this.getConversation(conversationId, userId);
      if (!conv) return [];
      return getAll(
        `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT ?`,
        [conversationId, limit]
      );
    } catch (err) {
      return [];
    }
  }

  getOrCreateDefaultConversation(userId = 'default-user') {
    try {
      let conv = getOne(`SELECT * FROM conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`, [userId]);
      if (!conv) {
        const id = generateId();
        const now = new Date().toISOString();
        run(
          `INSERT INTO conversations (id, title, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
          [id, 'Default Conversation', userId, now, now]
        );
        conv = { id, title: 'Default Conversation', user_id: userId, created_at: now, updated_at: now };
      }
      return conv;
    } catch (err) {
      return null;
    }
  }
}

module.exports = new ConversationService();
