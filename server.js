const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const path = require('path');
const socketHandler = require('./src/sockets/socket');
dotenv.config();
if (!process.env.RECEPTIONIST_KEY || !process.env.OBSERVER_KEY || !process.env.SAFETY_KEY) {
    console.log("Error. Employee security keys are not set! Exit.", process.env.RECEPTIONIST_KEY, process.env.OBSERVER_KEY, process.env.SAFETY_KEY);
    process.exit(1);
} else {
    console.log("Employee security keys: Receptionist -", process.env.RECEPTIONIST_KEY, "Safety Official -", process.env.SAFETY_KEY, "Lap-line Observer -", process.env.OBSERVER_KEY);
}
const PORT = process.env.PORT || 3000;
const {Server} = require('socket.io');

const io = new Server(server, {cors: {origin: '*'}});

app.use(cookieParser());
app.use(express.json());
const authRoutes = require('./src/routes/auth');

app.use('/auth', authRoutes);
app.use(express.static(path.join(__dirname, 'client', 'build')));

app.get('*', (req, res) => {
    console.log("general router *")
    res.sendFile(path.join(__dirname, 'client', 'build', 'index.html'));
});

socketHandler(io);

server.listen(PORT, () => {
    console.log(`Server started at http://localhost:${PORT}`);
});