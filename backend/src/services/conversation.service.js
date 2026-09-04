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
      return { id, title, created_at: now };
    } catch (err) {
      return null;
    }
  }

  getConversation(id) {
    try {
      return getOne(`SELECT * FROM conversations WHERE id = ?`, [id]);
    } catch (err) {
      return null;
    }
  }

  listConversations(limit = 20) {
    try {
      return getAll(`SELECT * FROM conversations ORDER BY updated_at DESC LIMIT ?`, [limit]);
    } catch (err) {
      return [];
    }
  }

  deleteConversation(id) {
    try {
      run(`DELETE FROM messages WHERE conversation_id = ?`, [id]);
      run(`DELETE FROM conversations WHERE id = ?`, [id]);
      return true;
    } catch (err) {
      return false;
    }
  }

  addMessage(conversationId, role, content, provider, model) {
    try {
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

  getMessages(conversationId, limit = 50) {
    try {
      return getAll(
        `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT ?`,
        [conversationId, limit]
      );
    } catch (err) {
      return [];
    }
  }

  getOrCreateDefaultConversation() {
    try {
      let conv = getOne(`SELECT * FROM conversations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`, ['default-user']);
      if (!conv) {
        const id = generateId();
        const now = new Date().toISOString();
        run(
          `INSERT INTO conversations (id, title, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
          [id, 'Default Conversation', 'default-user', now, now]
        );
        conv = { id, title: 'Default Conversation', user_id: 'default-user', created_at: now, updated_at: now };
      }
      return conv;
    } catch (err) {
      return null;
    }
  }
}

module.exports = new ConversationService();
