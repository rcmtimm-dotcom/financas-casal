import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_CATEGORIES = [
  { name: 'Alimentação', color: '#FF6B6B', icon: '🍔' },
  { name: 'Transporte', color: '#4ECDC4', icon: '🚗' },
  { name: 'Saúde', color: '#45B7D1', icon: '⚕️' },
  { name: 'Educação', color: '#96CEB4', icon: '📚' },
  { name: 'Lazer', color: '#FFEAA7', icon: '🎮' },
  { name: 'Utilities', color: '#DFE6E9', icon: '💡' },
  { name: 'Compras', color: '#A29BFE', icon: '🛍️' },
  { name: 'Outros', color: '#74B9FF', icon: '📌' },
];

async function seedCategories() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'financas_casal',
    });

    console.log('✅ Conectado ao banco de dados');

    // Limpar categorias existentes
    await connection.execute('DELETE FROM categories WHERE isDefault = true');
    console.log('🗑️  Categorias padrão removidas');

    // Inserir novas categorias
    for (const category of DEFAULT_CATEGORIES) {
      await connection.execute(
        'INSERT INTO categories (name, color, icon, isDefault, createdAt, updatedAt) VALUES (?, ?, ?, true, NOW(), NOW())',
        [category.name, category.color, category.icon]
      );
    }

    console.log(`✅ ${DEFAULT_CATEGORIES.length} categorias padrão adicionadas com sucesso!`);

    // Listar categorias
    const [categories] = await connection.execute('SELECT * FROM categories WHERE isDefault = true');
    console.log('\n📋 Categorias adicionadas:');
    categories.forEach(cat => {
      console.log(`  ${cat.icon} ${cat.name} (${cat.color})`);
    });

  } catch (error) {
    console.error('❌ Erro ao fazer seed de categorias:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedCategories();
