// 1. Import Library ที่จำเป็น
const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config(); // โหลด .env เข้า process.env

// 2. สร้าง Express App
const app = express();
app.use(cors());
app.use(express.json());

// 3. ดึงค่าจาก .env
const PORT = process.env.PORT || 3001;
const CONFIG_SERVER_URL = process.env.CONFIG_SERVER_URL;
const LOG_SERVER_URL = process.env.LOG_SERVER_URL;
const LOG_API_TOKEN = process.env.LOG_API_TOKEN;

// 4. สร้าง Route ทดสอบ
app.get('/', (req, res) => {
  res.send('Drone API Server is running!');
});

// === Endpoint 1: GET /configs/:droneId ===
app.get('/configs/:droneId', async (req, res) => {
  try {
    const { droneId } = req.params;

    // 1. เรียก Server1
    const response = await axios.get(CONFIG_SERVER_URL);
    
    // --- 💡 FIX: แก้ไขตรงนี้ ---
    // ข้อมูลจริงอยู่ใน response.data.data (ตามรูปที่คุณส่งมา)
    const configs = response.data.data; 

    // 2. หา config ของ droneId ที่ตรงกัน
    const config = configs.find(c => c.drone_id == droneId);

    if (!config) {
      return res.status(404).json({ error: 'Drone config not found' });
    }

    // 3. ตอบกลับเฉพาะ field ที่กำหนด
    res.json({
      drone_id: config.drone_id,
      drone_name: config.drone_name,
      light: config.light,
      country: config.country,
      weight: config.weight,
    });

  } catch (error) {
    console.error('Error fetching config:', error.message);
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

// === Endpoint 2: GET /status/:droneId ===
app.get('/status/:droneId', async (req, res) => {
  try {
    const { droneId } = req.params;

    // 1. เรียก Server1
    const response = await axios.get(CONFIG_SERVER_URL);
    
    // --- 💡 FIX: แก้ไขตรงนี้ ---
    const configs = response.data.data;

    // 2. หา config
    const config = configs.find(c => c.drone_id == droneId);

    if (!config) {
      return res.status(404).json({ error: 'Drone status not found' });
    }

    // 3. ตอบกลับเฉพาะ condition
    res.json({
      condition: config.condition,
    });

  } catch (error) {
    console.error('Error fetching status:', error.message);
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

// === Endpoint 3: GET /logs/:droneId ===
app.get('/logs/:droneId', async (req, res) => {
  try {
    const { droneId } = req.params;

    const headers = {
      'Authorization': `Bearer ${LOG_API_TOKEN}`,
    };
    const params = {
      filter: `(drone_id='${droneId}')`,
      sort: '-created',
      perPage: 12,
    };

    // 1. เรียก Server2
    const response = await axios.get(LOG_SERVER_URL, { headers, params });
    const logs = response.data.items; // PocketBase ส่งข้อมูลมาใน .items

    // 2. จัดรูปแบบข้อมูล
    const formattedLogs = logs.map(log => ({
      drone_id: log.drone_id,
      drone_name: log.drone_name,
      created: log.created,
      country: log.country,
      celsius: log.celsius,
    }));

    res.json(formattedLogs);

  } catch (error) {
    console.error('Error fetching logs:', error.message);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

// === Endpoint 4: POST /logs ===
app.post('/logs', async (req, res) => {
  try {
    const body = req.body; 

    const payload = {
      drone_id: body.drone_id,
      drone_name: body.drone_name,
      country: body.country,
      celsius: body.celsius,
    };

    const headers = {
      'Authorization': `Bearer ${LOG_API_TOKEN}`,
      'Content-Type': 'application/json',
    };

    // 2. ส่งข้อมูลไปสร้างที่ Server 2
    await axios.post(LOG_SERVER_URL, payload, { headers });

    // 3. ตอบกลับว่าสำเร็จ
    res.status(201).json({ message: 'Log created successfully' });

  } catch (error) {
    console.error('Error creating log:', error.message);
    res.status(500).json({ error: 'Failed to create log' });
  }
});


// 5. สั่งให้ Server เริ่มทำงาน
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});