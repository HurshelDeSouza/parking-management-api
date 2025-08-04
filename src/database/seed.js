const pool = require('./connection');
const bcrypt = require('bcryptjs');

const seedData = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Crear usuario administrador por defecto
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await client.query(`
      INSERT INTO users (email, password, name, role) 
      VALUES ($1, $2, $3, $4) 
      ON CONFLICT (email) DO NOTHING
    `, ['admin@parking.com', hashedPassword, 'Administrador', 'admin']);

    // Crear usuario empleado por defecto
    const employeePassword = await bcrypt.hash('employee123', 10);
    await client.query(`
      INSERT INTO users (email, password, name, role) 
      VALUES ($1, $2, $3, $4) 
      ON CONFLICT (email) DO NOTHING
    `, ['employee@parking.com', employeePassword, 'Empleado', 'employee']);

    // Crear usuario cliente por defecto
    const clientPassword = await bcrypt.hash('client123', 10);
    await client.query(`
      INSERT INTO users (email, password, name, role) 
      VALUES ($1, $2, $3, $4) 
      ON CONFLICT (email) DO NOTHING
    `, ['client@parking.com', clientPassword, 'Cliente', 'client']);

    // Crear plazas de parking (50 plazas)
    for (let i = 1; i <= 50; i++) {
      await client.query(`
        INSERT INTO parking_spots (spot_number) 
        VALUES ($1) 
        ON CONFLICT (spot_number) DO NOTHING
      `, [`A${i.toString().padStart(2, '0')}`]);
    }

    await client.query('COMMIT');
    console.log('Datos iniciales creados exitosamente');
    console.log('Usuarios creados:');
    console.log('- Admin: admin@parking.com / admin123');
    console.log('- Empleado: employee@parking.com / employee123');
    console.log('- Cliente: client@parking.com / client123');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creando datos iniciales:', error);
    throw error;
  } finally {
    client.release();
  }
};

if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = seedData;