require('dotenv').config();

const express = require('express');
const ejs = require('ejs');
const http = require('http');
const path = require('path');
const mongoose = require('mongoose');
const socketIO = require ('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'public'));
app.engine('html', ejs.renderFile);


function connectDB() {
    const dbUrl = 'mongodb+srv://ro77costa:p57Rms8t3DgZtAkS@cluster0.sqjprq6.mongodb.net/rede_social?retryWrites=true&w=majority';
    
    mongoose.connect(dbUrl, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    });

    mongoose.connection.on('error', console.error.bind(console, '❌ Erro de conexão:'));
    
    mongoose.connection.once('open', () => console.log('✅ Conectado ao MongoDB!'));
}

connectDB();

const PostSchema = new mongoose.Schema({
    titulo: {type: String, required: true},
    texto: { type: String, required: true},
    data_hora: { type: Date, default: Date.now }
});

const Post = mongoose.model('Post', PostSchema);

app.get('/', (req, res) => {
    res.render('index.html');
});

io.on('connection', async (socket) => {
    console.log('🟢 Novo usuário conectado:', socket.id);

    // Envia todos os posts já existentes
    try {
        const posts = await Post.find().sort({ data_hora: -1 });
        socket.emit('previousPosts', posts);
    } catch (err) {
        console.error("Erro ao buscar posts:", err);
    }

    // Recebe um post novo do front
    socket.on('newPost', async (data) => {
        try {
            let titulo = data.titulo;
            let texto = data.texto;

            const post = new Post({titulo, texto});
            await post.save();

            // Envia para todos os conectados
            io.emit('receivedPost', post);
        } catch (err) {
            console.error("Erro ao salvar post:", err);
        }
    });

    socket.on('disconnect', () => {
        console.log('🔴 Usuário saiu:', socket.id);
    });
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Servidor Rodando em - http://localhost:${PORT}`);
});

