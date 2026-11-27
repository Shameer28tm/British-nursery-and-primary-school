import { createApp } from './app.js';

const { app, config } = createApp();

app.listen(config.port, () => {
  console.log(
    `British School AI API listening on http://localhost:${config.port} (DEMO_MODE=${config.demoMode})`,
  );
});
