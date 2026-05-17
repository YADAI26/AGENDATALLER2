const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos HTML, CSS y JS desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// CONFIGURACIÓN DE TU MYSQL WORKBENCH
// ==========================================
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',               
    password: 'Yadai!26#',   // Tu contraseña real de MySQL Workbench ya integrada
    database: 'agenda_db'
});

db.connect((err) => {
    if (err) {
        console.error('Error conectando a MySQL Workbench:', err);
        return;
    }
    console.log('¡Conectado con éxito a MySQL Workbench!');
});

// ==========================================
// MÓDULO 1: AUTENTICACIÓN (RF-01)
// ==========================================
app.post('/api/login', (req, res) => {
    const { correo, contrasena } = req.body;
    db.query('SELECT id, nombre_completo, turno FROM usuarios WHERE correo = ? AND contrasena = ?', 
    [correo, contrasena], (err, results) => {
        if (err) return res.status(500).json({ success: false, mensaje: 'Error en el servidor' });
        
        if (results.length > 0) {
            res.json({ success: true, usuario: results[0] });
        } else {
            res.json({ success: false, mensaje: 'Usuario o contraseña incorrectos' });
        }
    });
});

// ==========================================
// MÓDULO 2: GESTIÓN DE TAREAS (CRUD)
// ==========================================

// 1. Obtener tareas de un usuario (RF-09, RF-10)
app.get('/api/tareas/:usuario_id', (req, res) => {
    const { usuario_id } = req.params;
    db.query('SELECT * FROM tareas WHERE usuario_id = ? ORDER BY fecha ASC, hora ASC', [usuario_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 2. Crear nueva tarea (RF-04, RN-01, RN-02, RN-05)
app.post('/api/tareas', (req, res) => {
    const { usuario_id, titulo, descripcion, fecha, hora, prioridad } = req.body;
    
    // Regla de negocio: Validar campos obligatorios (RN-01)
    if (!titulo || !fecha) {
        return res.status(400).json({ success: false, mensaje: 'Título y Fecha son obligatorios' });
    }

    const query = 'INSERT INTO tareas (usuario_id, titulo, descripcion, fecha, hora, prioridad, estado) VALUES (?, ?, ?, ?, ?, ?, "pendiente")';
    db.query(query, [usuario_id, titulo, descripcion, fecha, hora || null, prioridad || 'media'], (err, result) => {
        if (err) return res.status(500).json({ success: false, mensaje: 'Error al guardar la tarea' });
        res.json({ success: true, id: result.insertId });
    });
});

// 3. Cambiar estado de una tarea (Completada / Pendiente) (RF-07, RF-08)
app.put('/api/tareas/:id/estado', (req, res) => {
    const { id } = req.params;
    const { estado } = req.body; 

    db.query('UPDATE tareas SET estado = ? WHERE id = ?', [estado, id], (err, result) => {
        if (err) return res.status(500).json({ success: false, mensaje: 'Error al actualizar estado' });
        res.json({ success: true });
    });
});

// 4. Eliminar una tarea (RF-06)
app.delete('/api/tareas/:id', (req, res) => {
    const { id } = req.params;
    db.query('DELETE FROM tareas WHERE id = ?', [id], (err, result) => {
        if (err) return res.status(500).json({ success: false, mensaje: 'Error al eliminar tarea' });
        res.json({ success: true });
    });
});

// ==========================================
// MÓDULO 3: REPORTE SIMPLE (RF-17)
// ==========================================
app.get('/api/reporte/:usuario_id', (req, res) => {
    const { usuario_id } = req.params;
    const query = `
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) as pendientes,
            SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as completadas
        FROM tareas WHERE usuario_id = ?`;
        
    db.query(query, [usuario_id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

// ==========================================
// MÓDULO 4: CONTROL DE SUPERVISOR (Jefe de Piso)
// ==========================================
// Endpoint para que el admin consulte la lista completa de personal y sus turnos
app.get('/api/usuarios/lista', (req, res) => {
    db.query('SELECT id, nombre_completo, correo, turno FROM usuarios', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});
// ==========================================
// MÓDULO 5: PACIENTES / CONTROL DE CAMAS (RF-13, RN-05)
// ==========================================

// 1. Obtener lista completa de pacientes asignados a camas
app.get('/api/pacientes', (req, res) => {
    db.query('SELECT * FROM pacientes_camas ORDER BY cama_habitacion ASC', (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 2. Registrar un nuevo paciente en una cama
app.post('/api/pacientes', (req, res) => {
    const { nombre_paciente, cama_habitacion, diagnostico_general, fecha_ingreso } = req.body;
    
    if (!nombre_paciente || !cama_habitacion) {
        return res.status(400).json({ success: false, mensaje: 'Nombre y Cama son obligatorios' });
    }

    const query = 'INSERT INTO pacientes_camas (nombre_paciente, cama_habitacion, diagnostico_general, fecha_ingreso) VALUES (?, ?, ?, ?)';
    db.query(query, [nombre_paciente, cama_habitacion, diagnostico_general, fecha_ingreso], (err, result) => {
        if (err) return res.status(500).json({ success: false, mensaje: 'Error al registrar paciente' });
        res.json({ success: true, id: result.insertId });
    });
});
// Iniciar servidor local
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});