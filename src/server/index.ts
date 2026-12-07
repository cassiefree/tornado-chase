import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import {
  context,
  createServer,
  getServerPort,
  reddit,
} from '@devvit/web/server';
import { api } from './routes/api';

const app = new Hono();

app.route('/api', api);

app.post('/internal/menu/create-tornado-chase', async (c) => {
  const { subredditName } = context;

  if (!subredditName) {
    return c.json(
      { showToast: 'Could not determine the subreddit for this action.' },
      400
    );
  }

  try {
    await reddit.submitCustomPost({
      subredditName,
      title: 'Tornado Chase',
      entry: 'default',
    });

    return c.json({
      showToast: {
        text: 'Tornado Chase post created.',
        appearance: 'success',
      },
    });
  } catch (error) {
    console.error('Create Tornado Chase Post Error:', error);
    return c.json(
      { showToast: 'Unable to create the Tornado Chase post. Please try again.' },
      500
    );
  }
});

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
