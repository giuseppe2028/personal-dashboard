import shoppingRouter from './routes/ShoppingRoutes.js'
import revenueRouter from './routes/RevenueRoutes.js'
import express from "express";
import { connectToDatabase } from './db/dbConfig.js';
import 'dotenv/config';

connectToDatabase();

const app = express()
const port = 3000

app.use(express.json())
app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.use("/shopping",shoppingRouter)
app.use("/revenue",revenueRouter)

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
