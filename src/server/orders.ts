import "server-only";
import type { Order } from "@/types";
import { db } from "@/server/db";
import { generateOrderId } from "@/lib/order";

/** Persists an order; regenerates the ID on the (very unlikely) chance of a collision. */
export async function insertOrder(userId: string, order: Order): Promise<Order> {
  const client = await db();
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = attempt === 0 ? order : { ...order, id: generateOrderId() };
    try {
      await client.execute({
        sql: `INSERT INTO orders (id, user_id, status, data, net_payable, total_saved, created_at)
              VALUES (?, ?, 'placed', ?, ?, ?, ?)`,
        args: [
          candidate.id,
          userId,
          JSON.stringify(candidate),
          candidate.netPayable,
          candidate.totalSaved,
          Date.parse(candidate.createdAt),
        ],
      });
      return candidate;
    } catch (error) {
      if (!(error instanceof Error && /UNIQUE constraint failed: orders\.id/.test(error.message))) throw error;
    }
  }
  throw new Error("Could not allocate an order ID");
}

export async function listOrdersForUser(userId: string): Promise<Order[]> {
  const result = await (await db()).execute({
    sql: "SELECT data FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20",
    args: [userId],
  });
  return result.rows.map((row) => JSON.parse(String(row.data)) as Order);
}
