import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as bcrypt from 'bcrypt';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('Seeding database...\n');

    // Create demo users
    console.log('Creating demo users...');
    const password = await bcrypt.hash('password123', 10);

    const user1 = await client.query(
      `INSERT INTO users (username, email, password_hash) 
       VALUES ($1, $2, $3) RETURNING id`,
      ['trader_alice', 'alice@example.com', password]
    );

    const user2 = await client.query(
      `INSERT INTO users (username, email, password_hash) 
       VALUES ($1, $2, $3) RETURNING id`,
      ['trader_bob', 'bob@example.com', password]
    );

    const user3 = await client.query(
      `INSERT INTO users (username, email, password_hash) 
       VALUES ($1, $2, $3) RETURNING id`,
      ['trader_carol', 'carol@example.com', password]
    );

    console.log('✓ Created 3 demo users');

    // Create wallets with initial balance
    console.log('Creating wallets...');
    await client.query(
      `INSERT INTO wallets (user_id, balance) VALUES ($1, $2)`,
      [user1.rows[0].id, 10000.00]
    );
    await client.query(
      `INSERT INTO wallets (user_id, balance) VALUES ($1, $2)`,
      [user2.rows[0].id, 10000.00]
    );
    await client.query(
      `INSERT INTO wallets (user_id, balance) VALUES ($1, $2)`,
      [user3.rows[0].id, 10000.00]
    );
    console.log('✓ Created wallets with $10,000 each');

    // Create sample markets
    console.log('Creating sample markets...');

    // Market 1: Lakers vs Warriors
    const market1 = await client.query(
      `INSERT INTO markets (title, description, category, sport, event_date, close_date, status, resolution_criteria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        'Los Angeles Lakers vs Golden State Warriors',
        'NBA Regular Season Game - Who will win?',
        'Basketball',
        'NBA',
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 - 60 * 60 * 1000), // 1 hour before
        'OPEN',
        'Winner determined by final score at end of regulation or overtime'
      ]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market1.rows[0].id, 'Lakers Win', 'Los Angeles Lakers win the game', 0.55]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market1.rows[0].id, 'Warriors Win', 'Golden State Warriors win the game', 0.45]
    );

    // Market 2: Super Bowl Winner
    const market2 = await client.query(
      `INSERT INTO markets (title, description, category, sport, event_date, close_date, status, resolution_criteria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        'Super Bowl LIX Winner',
        'Which team will win Super Bowl LIX?',
        'Football',
        'NFL',
        new Date('2026-02-08'),
        new Date('2026-02-08'),
        'OPEN',
        'Winner determined by final score at end of game'
      ]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market2.rows[0].id, 'Kansas City Chiefs', 'Chiefs win Super Bowl LIX', 0.25]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market2.rows[0].id, 'San Francisco 49ers', '49ers win Super Bowl LIX', 0.20]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market2.rows[0].id, 'Buffalo Bills', 'Bills win Super Bowl LIX', 0.15]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market2.rows[0].id, 'Other Team', 'Any other team wins', 0.40]
    );

    // Market 3: Premier League Match
    const market3 = await client.query(
      `INSERT INTO markets (title, description, category, sport, event_date, close_date, status, resolution_criteria)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        'Manchester United vs Liverpool',
        'Premier League Match - Match Result',
        'Soccer',
        'Premier League',
        new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 - 2 * 60 * 60 * 1000), // 2 hours before
        'OPEN',
        'Winner determined by score at end of 90 minutes plus injury time (excludes extra time)'
      ]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market3.rows[0].id, 'Manchester United Win', 'Man Utd wins', 0.35]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market3.rows[0].id, 'Draw', 'Match ends in a draw', 0.30]
    );

    await client.query(
      `INSERT INTO outcomes (market_id, name, description, current_price)
       VALUES ($1, $2, $3, $4)`,
      [market3.rows[0].id, 'Liverpool Win', 'Liverpool wins', 0.35]
    );

    console.log('✓ Created 3 sample markets with outcomes');

    await client.query('COMMIT');

    console.log('\n✓ Database seeded successfully!');
    console.log('\nDemo accounts:');
    console.log('  Email: alice@example.com | Password: password123');
    console.log('  Email: bob@example.com   | Password: password123');
    console.log('  Email: carol@example.com | Password: password123');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error seeding database:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();

