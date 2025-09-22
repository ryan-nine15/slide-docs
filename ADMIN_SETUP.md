# Documentation Admin System Setup Guide

This guide will help you set up the admin interface for your Docusaurus documentation system with Supabase backend.

## 🚀 Quick Start

### 1. Supabase Configuration

You'll need the following from your Supabase project:

1. **Project URL**: Found in Project Settings > API
2. **Anon Key**: Found in Project Settings > API  
3. **Service Role Key**: Found in Project Settings > API (keep this secret!)

### 2. Environment Setup

1. Copy the example environment file:
   ```bash
   cp env.example .env
   ```

2. Update `.env` with your Supabase credentials:
   ```env
   REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co
   REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   ```

### 3. Database Setup

1. Run the SQL schema in your Supabase SQL Editor:
   ```bash
   # Copy the contents of supabase-schema.sql and run it in Supabase
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your first admin user:
   ```bash
   npm run setup-users
   ```

### 4. Start Development

```bash
npm run dev
```

This will:
- Sync documentation from Supabase
- Start the Docusaurus development server
- Make the admin interface available at `/admin`

## 📋 Detailed Setup Instructions

### Database Schema

The system uses the following main tables:

- **users**: Tech team members with roles (admin, editor, viewer)
- **doc_categories**: Documentation categories/sections
- **documentation**: Main documentation content
- **doc_versions**: Version history for documents
- **media**: File uploads and attachments
- **settings**: System configuration

### User Roles

- **Admin**: Full access to all features, user management, settings
- **Editor**: Can create, edit, and publish documentation
- **Viewer**: Read-only access to admin interface

### Admin Interface Features

#### Documentation Management
- Create new documents with markdown editor
- Edit existing documents with version history
- Publish/unpublish documents
- Organize by categories
- Preview mode for content

#### Category Management
- Create and manage documentation categories
- Automatic sidebar generation
- Category-based organization

#### User Management (Admin only)
- Create new users
- Update user roles
- View user activity

### Deployment Workflow

1. **Content Creation**: Tech team members use the admin interface to create/edit documentation
2. **Publishing**: Documents are marked as "published" in Supabase
3. **Sync**: The sync script pulls published content from Supabase
4. **Build**: Docusaurus builds the static site with the latest content
5. **Deploy**: The built site is deployed to your hosting platform

## 🔧 Configuration

### Supabase Row Level Security

The system uses Row Level Security (RLS) policies to ensure:
- Only authenticated users can access admin features
- Users can only see/edit content based on their role
- Published content is visible to everyone

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `REACT_APP_SUPABASE_URL` | Your Supabase project URL | Yes |
| `REACT_APP_SUPABASE_ANON_KEY` | Supabase anon/public key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `JWT_SECRET` | Custom JWT secret (optional) | No |

### Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development with doc sync |
| `npm run build` | Build for production with doc sync |
| `npm run sync-docs` | Sync docs from Supabase to local files |
| `npm run setup-users` | Interactive user management script |

## 🚀 Deployment

### Manual Deployment

1. Sync documentation:
   ```bash
   npm run sync-docs
   ```

2. Build the site:
   ```bash
   npm run build
   ```

3. Deploy the `build/` directory to your hosting platform

### Automated Deployment

You can set up automated deployment using GitHub Actions or similar CI/CD:

```yaml
# Example GitHub Actions workflow
name: Deploy Documentation
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run sync-docs
      - run: npm run build
      - name: Deploy to hosting platform
        # Add your deployment step here
```

## 🔒 Security Considerations

1. **Environment Variables**: Never commit `.env` files to version control
2. **Service Role Key**: Keep the service role key secret and only use server-side
3. **User Management**: Regularly review user access and remove inactive users
4. **Content Validation**: Consider adding content validation for user inputs

## 🐛 Troubleshooting

### Common Issues

1. **"Missing Supabase configuration"**
   - Check your `.env` file has the correct variables
   - Ensure environment variables are loaded properly

2. **"User not found in system"**
   - Run `npm run setup-users` to create users
   - Check user exists in both Auth and users table

3. **"Permission denied"**
   - Verify user has correct role (admin/editor)
   - Check RLS policies are set up correctly

4. **Sync script fails**
   - Verify service role key has correct permissions
   - Check Supabase project is accessible

### Getting Help

1. Check the browser console for client-side errors
2. Check the terminal for server-side errors
3. Verify Supabase dashboard for database issues
4. Review the sync script logs for detailed error messages

## 📚 API Reference

### Supabase Tables

#### users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role user_role DEFAULT 'viewer',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_login TIMESTAMP WITH TIME ZONE
);
```

#### documentation
```sql
CREATE TABLE documentation (
  id UUID PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(500) UNIQUE NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  category_id UUID REFERENCES doc_categories(id),
  status doc_status DEFAULT 'draft',
  order_index INTEGER DEFAULT 0,
  author_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  published_at TIMESTAMP WITH TIME ZONE
);
```

### Admin Interface Routes

- `/admin` - Main dashboard
- `/admin/login` - Login page
- `/admin/docs/new` - Create new document
- `/admin/docs/[id]` - Edit document
- `/admin/categories/new` - Create new category
- `/admin/categories/[id]` - Edit category

## 🎉 You're All Set!

Your documentation admin system is now ready to use. Tech team members can:

1. Visit `/admin` to access the interface
2. Create and edit documentation
3. Organize content by categories
4. Publish content that automatically syncs to your Docusaurus site

The system provides a seamless workflow from content creation to deployment, making it easy for your team to maintain up-to-date documentation.
