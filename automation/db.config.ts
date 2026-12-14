
import mysql from 'mysql2/promise';

const requiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Variável de ambiente ${name} não configurada.`);
  }

  return value;
};

export const db = mysql.createPool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: requiredEnv('DB_USERNAME'),
  password: requiredEnv('DB_PASSWORD'),
  database: requiredEnv('DB_DATABASE'),
  waitForConnections: true,
  connectionLimit: 2,
});

// Verifica a conexão com o banco.
export async function testDatabaseConnection(): Promise<void> {
  const connection = await db.getConnection();

  try {
    const [rows] = await connection.query(
      'SELECT DATABASE() AS database_name'
    );

    console.log('Conexão realizada:', rows);
  } finally {
    connection.release();
  }
}
