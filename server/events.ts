export function createEventBus() {
  const sseClients = new Set<any>();

  return {
    registerClient(res: any) {
      sseClients.add(res);
    },
    removeClient(res: any) {
      sseClients.delete(res);
    },
    broadcastPostsUpdated() {
      const payload = `event: posts_updated\ndata: ${JSON.stringify({ timestamp: Date.now() })}\n\n`;
      for (const client of sseClients) {
        client.write(payload);
      }
    },
    broadcastCommentsUpdated(postId: number | string) {
      const payload = `event: comments_updated\ndata: ${JSON.stringify({ postId, timestamp: Date.now() })}\n\n`;
      for (const client of sseClients) {
        client.write(payload);
      }
    },
  };
}

export type EventBus = ReturnType<typeof createEventBus>;
