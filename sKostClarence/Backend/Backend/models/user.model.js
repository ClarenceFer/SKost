import { DataTypes } from "sequelize";
import sequelize from "./index.js";

const Pengguna = sequelize.define("pengguna", {
  id_pengguna: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nama_pengguna: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM("admin", "pemilik", "penyewa", "pengelola"), allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  nomor_telepon: { type: DataTypes.STRING },
  foto_profile: { type: DataTypes.STRING },
  password: { type: DataTypes.STRING, allowNull: false },
  login_tipe: { type: DataTypes.ENUM("otp_wa", "otp_email", "local_login"), defaultValue: "local_login" }
}, { 
  timestamps: true, 
  createdAt: 'tanggal_daftar', 
  updatedAt: false,
  freezeTableName: true  // <<< PENTING: gunakan nama tabel persis
});

export default Pengguna;
