-- Supabase Database Schema for Documentation Management
-- Run this in your Supabase SQL Editor

-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create custom types
CREATE TYPE user_role AS ENUM ('admin', 'editor', 'viewer');
CREATE TYPE doc_status AS ENUM ('draft', 'published', 'archived');

-- Users table for tech team members
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'viewer',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- Documentation categories/sections
CREATE TABLE IF NOT EXISTS doc_categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Main documentation table
CREATE TABLE IF NOT EXISTS documentation (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    excerpt TEXT,
    category_id UUID REFERENCES doc_categories(id) ON DELETE SET NULL,
    status doc_status DEFAULT 'draft',
    order_index INTEGER DEFAULT 0,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE
);

-- Documentation versions for history tracking
CREATE TABLE IF NOT EXISTS doc_versions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    doc_id UUID REFERENCES documentation(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Media/files table for images and attachments
CREATE TABLE IF NOT EXISTS media (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Settings table for app configuration
CREATE TABLE IF NOT EXISTS settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    key VARCHAR(255) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_documentation_slug ON documentation(slug);
CREATE INDEX IF NOT EXISTS idx_documentation_status ON documentation(status);
CREATE INDEX IF NOT EXISTS idx_documentation_category ON documentation(category_id);
CREATE INDEX IF NOT EXISTS idx_doc_versions_doc_id ON doc_versions(doc_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE doc_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation ENABLE ROW LEVEL SECURITY;
ALTER TABLE doc_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all users" ON users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update user roles" ON users
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Documentation categories policies
CREATE POLICY "Anyone can view published categories" ON doc_categories
    FOR SELECT USING (true);

CREATE POLICY "Editors and admins can manage categories" ON doc_categories
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'editor')
        )
    );

-- Documentation policies
CREATE POLICY "Anyone can view published documentation" ON documentation
    FOR SELECT USING (status = 'published');

CREATE POLICY "Authenticated users can view all docs" ON documentation
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Editors and admins can manage documentation" ON documentation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'editor')
        )
    );

-- Doc versions policies
CREATE POLICY "Authenticated users can view doc versions" ON doc_versions
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Editors and admins can manage doc versions" ON doc_versions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'editor')
        )
    );

-- Media policies
CREATE POLICY "Authenticated users can view media" ON media
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Editors and admins can manage media" ON media
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'editor')
        )
    );

-- Settings policies
CREATE POLICY "Authenticated users can view settings" ON settings
    FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage settings" ON settings
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Functions for automatic timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_doc_categories_updated_at BEFORE UPDATE ON doc_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documentation_updated_at BEFORE UPDATE ON documentation
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to create doc version when documentation is updated
CREATE OR REPLACE FUNCTION create_doc_version()
RETURNS TRIGGER AS $$
DECLARE
    version_num INTEGER;
BEGIN
    -- Get the next version number
    SELECT COALESCE(MAX(version_number), 0) + 1 
    INTO version_num 
    FROM doc_versions 
    WHERE doc_id = NEW.id;
    
    -- Insert new version
    INSERT INTO doc_versions (doc_id, title, content, version_number, author_id)
    VALUES (NEW.id, NEW.title, NEW.content, version_num, NEW.author_id);
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for doc versions
CREATE TRIGGER create_doc_version_trigger 
    AFTER UPDATE ON documentation
    FOR EACH ROW 
    WHEN (OLD.content IS DISTINCT FROM NEW.content OR OLD.title IS DISTINCT FROM NEW.title)
    EXECUTE FUNCTION create_doc_version();

-- Insert default categories
INSERT INTO doc_categories (name, slug, description, order_index) VALUES
('Getting Started', 'getting-started', 'Basic setup and installation guides', 1),
('Configuration', 'configuration', 'App settings and customization', 2),
('Features', 'features', 'Detailed feature documentation', 3),
('Troubleshooting', 'troubleshooting', 'Common issues and solutions', 4),
('API Reference', 'api-reference', 'Technical API documentation', 5)
ON CONFLICT (slug) DO NOTHING;

-- Insert default settings
INSERT INTO settings (key, value, description) VALUES
('site_title', 'Slide Documentation', 'Main site title'),
('site_description', 'Beautiful slide carts for your Shopify store', 'Site description'),
('allow_registration', 'false', 'Allow new user registration'),
('max_file_size', '10485760', 'Maximum file upload size in bytes (10MB)')
ON CONFLICT (key) DO NOTHING;

-- Create a function to get user role
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID)
RETURNS user_role AS $$
DECLARE
    user_role_val user_role;
BEGIN
    SELECT role INTO user_role_val FROM users WHERE id = user_id;
    RETURN COALESCE(user_role_val, 'viewer'::user_role);
END;
$$ language 'plpgsql' SECURITY DEFINER;
