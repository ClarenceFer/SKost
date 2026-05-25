import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Layout, Menu, theme } from 'antd';
import { NotebookPen } from 'lucide-react';
import {
  HomeOutlined,
  TeamOutlined,
  ProfileOutlined,
  InboxOutlined,
  ExclamationCircleOutlined,
  FormOutlined,
  HistoryOutlined,
  UserOutlined,
  DollarOutlined,
  ThunderboltOutlined,
  CloudOutlined,
} from '@ant-design/icons';

const { Sider } = Layout;

// Define menu items with their keys and labels
const items = [
  {
    key: '/pengelola', // Updated to match the base path in App.jsx
    icon: <HomeOutlined />,
    label: 'Dashboard',
  },
  {
    key: '/pengelola/keuangan',
    icon: <DollarOutlined />,
    label: 'Laporan Keuangan',
  },
  {
    key: '/pengelola/meteran-air',
    icon: <CloudOutlined />,
    label: 'Meteran Air',
  },
  {
    key: '/pengelola/meteran-listrik',
    icon: <ThunderboltOutlined />,
    label: 'Meteran Listrik',
  },
  {
    key: '/pengelola/layanan-survey',
    icon: <NotebookPen size={15}/>,
    label: 'Buku Tamu'
  }
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const selectedKeys = [location.pathname];

  const handleMenuClick = ({ key }) => {
    navigate(key);
  };

  return (
    <Sider
      breakpoint="lg"
      collapsedWidth="0"
      onCollapse={(collapsed, type) => {
        console.log(collapsed, type);
      }}
      // Mengubah background ke warna gelap
      style={{
        background: '#001529', // Warna gelap
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Logo Section - Disesuaikan untuk tema gelap */}
      <div
        style={{
          padding: '24px 16px',
          fontSize: '20px',
          fontWeight: 'bold',
          textAlign: 'center',
          color: '#fff', // Warna teks putih
        }}
      >
        Manajemen Kos
      </div>
      <div className="demo-logo-vertical" />

      {/* Menu Section - Menggunakan mode 'dark' Ant Design */}
      <Menu
        theme="dark" // Mengaktifkan tema gelap untuk menu
        mode="inline"
        selectedKeys={selectedKeys}
        defaultSelectedKeys={['/user']}
        style={{
          flexGrow: 1,
          borderRight: 0,
        }}
        items={items}
        onClick={handleMenuClick}
      />
    </Sider>
  );
};

export default Sidebar;