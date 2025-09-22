import React, { useState, useEffect } from 'react';
import Layout from '@theme/Layout';
import { createClient } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { 
  FiFileText, 
  FiUsers, 
  FiSettings, 
  FiPlus, 
  FiEdit, 
  FiTrash2, 
  FiEye,
  FiLogOut,
  FiMenu,
  FiX
} from 'react-icons/fi';

// Supabase configuration - replace with your actual values
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || 'your-supabase-url';
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 'your-supabase-anon-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
}

interface Documentation {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
  doc_categories: {
    name: string;
    slug: string;
  };
  users: {
    name: string;
  };
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

const AdminDashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [docs, setDocs] = useState<Documentation[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'docs' | 'categories' | 'users' | 'settings'>('docs');
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
    loadData();
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      if (userData && ['admin', 'editor'].includes(userData.role)) {
        setUser(userData);
      } else {
        navigate('/admin/login');
      }
    } else {
      navigate('/admin/login');
    }
  };

  const loadData = async () => {
    try {
      // Load documentation
      const { data: docsData } = await supabase
        .from('documentation')
        .select(`
          *,
          doc_categories(name, slug),
          users(name)
        `)
        .order('updated_at', { ascending: false });

      // Load categories
      const { data: categoriesData } = await supabase
        .from('doc_categories')
        .select('*')
        .order('order_index');

      setDocs(docsData || []);
      setCategories(categoriesData || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login');
  };

  const deleteDoc = async (id: string) => {
    if (confirm('Are you sure you want to delete this documentation?')) {
      const { error } = await supabase
        .from('documentation')
        .delete()
        .eq('id', id);
      
      if (!error) {
        loadData();
      }
    }
  };

  const toggleDocStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    const { error } = await supabase
      .from('documentation')
      .update({ 
        status: newStatus,
        published_at: newStatus === 'published' ? new Date().toISOString() : null
      })
      .eq('id', id);
    
    if (!error) {
      loadData();
    }
  };

  if (loading) {
    return (
      <Layout title="Admin Dashboard">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Admin Dashboard">
      <div className="flex h-screen bg-gray-100">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
          <div className="flex items-center justify-between h-16 px-6 border-b">
            <h1 className="text-xl font-bold text-gray-800">Admin Panel</h1>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden"
              >
                <FiX className="w-6 h-6" />
              </button>
          </div>
          
          <nav className="mt-6">
            <div className="px-6 mb-4">
              <p className="text-sm text-gray-500">Welcome, {user?.name}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
            </div>
            
            <div className="space-y-1 px-3">
              <button
                onClick={() => setActiveTab('docs')}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                  activeTab === 'docs' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <FiFileText className="w-5 h-5 mr-3" />
                Documentation
              </button>
              
              <button
                onClick={() => setActiveTab('categories')}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                  activeTab === 'categories' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <FiMenu className="w-5 h-5 mr-3" />
                Categories
              </button>
              
              {user?.role === 'admin' && (
                <>
                  <button
                    onClick={() => setActiveTab('users')}
                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                      activeTab === 'users' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <FiUsers className="w-5 h-5 mr-3" />
                    Users
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                      activeTab === 'settings' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <FiSettings className="w-5 h-5 mr-3" />
                    Settings
                  </button>
                </>
              )}
            </div>
          </nav>
          
          <div className="absolute bottom-0 w-full p-4 border-t">
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md"
            >
              <FiLogOut className="w-5 h-5 mr-3" />
              Logout
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white shadow-sm border-b">
            <div className="flex items-center justify-between h-16 px-6">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden"
              >
                <FiMenu className="w-6 h-6" />
              </button>
              
              <h2 className="text-lg font-semibold text-gray-800 capitalize">
                {activeTab === 'docs' && 'Documentation Management'}
                {activeTab === 'categories' && 'Categories Management'}
                {activeTab === 'users' && 'User Management'}
                {activeTab === 'settings' && 'Settings'}
              </h2>
              
              {activeTab === 'docs' && (
                <button
                  onClick={() => navigate('/admin/docs/new')}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <FiPlus className="w-4 h-4 mr-2" />
                  New Document
                </button>
              )}
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 overflow-auto p-6">
            {activeTab === 'docs' && (
              <div className="space-y-4">
                {docs.length === 0 ? (
                  <div className="text-center py-12">
                    <FiFileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No documentation yet</h3>
                    <p className="text-gray-500 mb-4">Get started by creating your first document.</p>
                    <button
                      onClick={() => navigate('/admin/docs/new')}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      <FiPlus className="w-4 h-4 mr-2" />
                      Create Document
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {docs.map((doc) => (
                      <div key={doc.id} className="bg-white rounded-lg shadow-sm border p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">{doc.title}</h3>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                doc.status === 'published' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {doc.status}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{doc.excerpt || 'No excerpt available'}</p>
                            <div className="flex items-center space-x-4 text-xs text-gray-500">
                              <span>Category: {doc.doc_categories?.name || 'Uncategorized'}</span>
                              <span>Author: {doc.users?.name || 'Unknown'}</span>
                              <span>Updated: {new Date(doc.updated_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() => navigate(`/admin/docs/${doc.id}`)}
                              className="p-2 text-gray-400 hover:text-blue-600"
                              title="Edit"
                            >
                              <FiEdit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => toggleDocStatus(doc.id, doc.status)}
                              className="p-2 text-gray-400 hover:text-green-600"
                              title={doc.status === 'published' ? 'Unpublish' : 'Publish'}
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteDoc(doc.id)}
                              className="p-2 text-gray-400 hover:text-red-600"
                              title="Delete"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'categories' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-gray-900">Categories</h3>
                  <button
                    onClick={() => navigate('/admin/categories/new')}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    <FiPlus className="w-4 h-4 mr-2" />
                    New Category
                  </button>
                </div>
                
                <div className="grid gap-4">
                  {categories.map((category) => (
                    <div key={category.id} className="bg-white rounded-lg shadow-sm border p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900">{category.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                          <p className="text-xs text-gray-500 mt-2">Slug: {category.slug}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => navigate(`/admin/categories/${category.id}`)}
                            className="p-2 text-gray-400 hover:text-blue-600"
                            title="Edit"
                          >
                            <FiEdit className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'users' && user?.role === 'admin' && (
              <div className="text-center py-12">
                <FiUsers className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">User Management</h3>
                <p className="text-gray-500">User management features coming soon...</p>
              </div>
            )}

            {activeTab === 'settings' && user?.role === 'admin' && (
              <div className="text-center py-12">
                <FiSettings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Settings</h3>
                <p className="text-gray-500">Settings management features coming soon...</p>
              </div>
            )}
          </main>
        </div>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </Layout>
  );
};

export default AdminDashboard;
