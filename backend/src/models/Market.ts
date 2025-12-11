import { query } from '../config/database';
import { Market, Outcome, MarketStatus, UUID } from '@predixt/shared';

export class MarketModel {
  static async findAll(status?: MarketStatus): Promise<Market[]> {
    let sql = `
      SELECT m.id, m.title, m.description, m.category, m.sport,
             m.event_date as "eventDate", m.close_date as "closeDate",
             m.status, m.resolution_criteria as "resolutionCriteria",
             m.created_at as "createdAt", m.updated_at as "updatedAt",
             m.resolved_at as "resolvedAt",
             json_agg(json_build_object(
               'id', o.id,
               'marketId', o.market_id,
               'name', o.name,
               'description', o.description,
               'currentPrice', o.current_price,
               'isWinning', o.is_winning,
               'createdAt', o.created_at,
               'updatedAt', o.updated_at
             )) as outcomes
      FROM markets m
      LEFT JOIN outcomes o ON m.id = o.market_id
    `;

    const params: any[] = [];
    if (status) {
      sql += ' WHERE m.status = $1';
      params.push(status);
    }

    sql += ' GROUP BY m.id ORDER BY m.event_date ASC';

    const result = await query<Market>(sql, params);
    return result.rows;
  }

  static async findById(id: UUID): Promise<Market | null> {
    const result = await query<Market>(
      `SELECT m.id, m.title, m.description, m.category, m.sport,
              m.event_date as "eventDate", m.close_date as "closeDate",
              m.status, m.resolution_criteria as "resolutionCriteria",
              m.created_at as "createdAt", m.updated_at as "updatedAt",
              m.resolved_at as "resolvedAt",
              json_agg(json_build_object(
                'id', o.id,
                'marketId', o.market_id,
                'name', o.name,
                'description', o.description,
                'currentPrice', o.current_price,
                'isWinning', o.is_winning,
                'createdAt', o.created_at,
                'updatedAt', o.updated_at
              )) as outcomes
       FROM markets m
       LEFT JOIN outcomes o ON m.id = o.market_id
       WHERE m.id = $1
       GROUP BY m.id`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async updateStatus(id: UUID, status: MarketStatus): Promise<Market> {
    const result = await query<Market>(
      `UPDATE markets SET status = $1
       WHERE id = $2
       RETURNING id, title, description, category, sport,
                 event_date as "eventDate", close_date as "closeDate",
                 status, resolution_criteria as "resolutionCriteria",
                 created_at as "createdAt", updated_at as "updatedAt",
                 resolved_at as "resolvedAt"`,
      [status, id]
    );
    return result.rows[0];
  }
}

export class OutcomeModel {
  static async findByMarketId(marketId: UUID): Promise<Outcome[]> {
    const result = await query<Outcome>(
      `SELECT id, market_id as "marketId", name, description,
              current_price as "currentPrice", is_winning as "isWinning",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM outcomes
       WHERE market_id = $1`,
      [marketId]
    );
    return result.rows;
  }

  static async findById(id: UUID): Promise<Outcome | null> {
    const result = await query<Outcome>(
      `SELECT id, market_id as "marketId", name, description,
              current_price as "currentPrice", is_winning as "isWinning",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM outcomes
       WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async updatePrice(id: UUID, price: number): Promise<Outcome> {
    const result = await query<Outcome>(
      `UPDATE outcomes SET current_price = $1
       WHERE id = $2
       RETURNING id, market_id as "marketId", name, description,
                 current_price as "currentPrice", is_winning as "isWinning",
                 created_at as "createdAt", updated_at as "updatedAt"`,
      [price, id]
    );
    return result.rows[0];
  }
}

