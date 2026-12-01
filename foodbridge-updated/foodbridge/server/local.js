import app from './app.js';

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`FoodBridge API ready on http://localhost:${port}/api/health`));
