import React, { useState, useEffect, useRef } from 'react';
import { Layout, Space, theme } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { Edit, Menu, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../supabaseConfig';
import { Avatar } from '../../../utils/avatarHelper';


const { Header } = Layout;

const Navbar = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const API_URL = 'https://clarenceapi.smartkos.com/api';

  // Fetch user data
  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const userResponse = await fetch(`${API_URL}/otp/auth/me?supabase_user_id=${session.user.id}`);
      if (userResponse.ok) {
        const user = await userResponse.json();
        setUserData(user);
      }
    } catch (err) {
      console.error('Error fetching user data:', err);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    // Navigasi ke halaman utama ('/')
    navigate('/');
  };

  return (
    <>
      {/* Komponen Header Ant Design menggantikan div .navbar lama */}
      <Header
        style={{
          padding: '0 16px',
          backgroundColor: colorBgContainer,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          height: '64px',
          position: 'relative',
          zIndex: 1000,
        }}
        className="responsive-navbar"
      >
        {/* Bagian kiri navbar */}
        <div className="navbar-left flex items-center gap-3">
          <h3 className="text-base sm:text-lg font-semibold whitespace-nowrap">
             Dashboard Kelola Akun
          </h3>
        </div>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center">
          <Space size="middle">
            <span className="user-greeting hidden lg:inline" style={{ color: '#555', fontWeight: '500' }}>
              👋 Halo, {userData?.nama_pengguna || 'Admin'}!
            </span>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileDropdownRef}>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Avatar 
                  src={userData?.foto_profile} 
                  name={userData?.nama_pengguna || 'User'} 
                  size={32}
                />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center gap-3 mb-2">
                      <Avatar 
                        src={userData?.foto_profile} 
                        name={userData?.nama_pengguna || 'User'} 
                        size={48}
                      />
                      <div>
                        <p className="font-semibold text-gray-900">{userData?.nama_pengguna || 'User'}</p>
                        <p className="text-sm text-gray-500">{userData?.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        navigate('/admin/edit-profile');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg text-left"
                    >
                      <Edit size={16} />
                      Edit Profile
                    </button>
                  </div>
                  <div className="p-2 border-t border-gray-200">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg text-left"
                    >
                      <LogoutOutlined />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Space>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-gray-600 hover:text-gray-800 focus:outline-none"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </Header>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div 
          className="md:hidden bg-white border-b border-gray-200 shadow-lg"
          style={{ position: 'relative', zIndex: 999 }}
        >
          <div className="px-4 py-3 space-y-3">
            <div className="pb-3 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <Avatar 
                  src={userData?.foto_profile} 
                  name={userData?.nama_pengguna || 'User'} 
                  size={40}
                />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{userData?.nama_pengguna || 'Admin'}</p>
                  <p className="text-xs text-gray-500">{userData?.email}</p>
                </div>
              </div>
            </div>
            
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/admin/edit-profile');
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <UserOutlined style={{ fontSize: '18px' }} />
              <span>Edit Profil</span>
            </button>

            <button
              onClick={() => {
                handleLogout();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium"
            >
              <LogoutOutlined />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
