#!/usr/bin/env node

/**
 * Script to sync documentation from Supabase to Docusaurus
 * This script fetches published documentation from Supabase and generates
 * markdown files for Docusaurus to use.
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration. Please check your environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Directories
const docsDir = path.join(__dirname, '../docs');
const blogDir = path.join(__dirname, '../blog');

// Ensure directories exist
if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

if (!fs.existsSync(blogDir)) {
  fs.mkdirSync(blogDir, { recursive: true });
}

/**
 * Generate frontmatter for markdown files
 */
function generateFrontmatter(doc, category) {
  const frontmatter = {
    id: doc.slug,
    title: doc.title,
    description: doc.excerpt || '',
    slug: doc.slug,
    sidebar_position: doc.order_index || 0,
  };

  if (category) {
    frontmatter.category = category.name;
  }

  if (doc.published_at) {
    frontmatter.date = new Date(doc.published_at).toISOString().split('T')[0];
  }

  return `---
${Object.entries(frontmatter)
  .map(([key, value]) => `${key}: ${typeof value === 'string' ? `"${value}"` : value}`)
  .join('\n')}
---

`;
}

/**
 * Sync documentation from Supabase
 */
async function syncDocumentation() {
  console.log('🔄 Syncing documentation from Supabase...');

  try {
    // Fetch published documentation with categories
    const { data: docs, error } = await supabase
      .from('documentation')
      .select(`
        *,
        doc_categories(name, slug, order_index)
      `)
      .eq('status', 'published')
      .order('order_index', { ascending: true });

    if (error) {
      throw error;
    }

    console.log(`📄 Found ${docs.length} published documents`);

    // Group documents by category
    const docsByCategory = {};
    const uncategorizedDocs = [];

    docs.forEach(doc => {
      if (doc.doc_categories) {
        const categorySlug = doc.doc_categories.slug;
        if (!docsByCategory[categorySlug]) {
          docsByCategory[categorySlug] = {
            category: doc.doc_categories,
            docs: []
          };
        }
        docsByCategory[categorySlug].docs.push(doc);
      } else {
        uncategorizedDocs.push(doc);
      }
    });

    // Create category directories and files
    for (const [categorySlug, categoryData] of Object.entries(docsByCategory)) {
      const categoryDir = path.join(docsDir, categorySlug);
      
      if (!fs.existsSync(categoryDir)) {
        fs.mkdirSync(categoryDir, { recursive: true });
      }

      // Create _category_.json for Docusaurus
      const categoryConfig = {
        label: categoryData.category.name,
        position: categoryData.category.order_index || 0,
        link: {
          type: 'generated-index',
          description: categoryData.category.description || `Documentation for ${categoryData.category.name}`,
        },
      };

      fs.writeFileSync(
        path.join(categoryDir, '_category_.json'),
        JSON.stringify(categoryConfig, null, 2)
      );

      // Create markdown files for each document
      categoryData.docs.forEach(doc => {
        const content = generateFrontmatter(doc, categoryData.category) + doc.content;
        const filePath = path.join(categoryDir, `${doc.slug}.md`);
        
        fs.writeFileSync(filePath, content);
        console.log(`✅ Created: ${filePath}`);
      });
    }

    // Handle uncategorized documents
    if (uncategorizedDocs.length > 0) {
      console.log(`📝 Processing ${uncategorizedDocs.length} uncategorized documents`);
      
      uncategorizedDocs.forEach(doc => {
        const content = generateFrontmatter(doc) + doc.content;
        const filePath = path.join(docsDir, `${doc.slug}.md`);
        
        fs.writeFileSync(filePath, content);
        console.log(`✅ Created: ${filePath}`);
      });
    }

    console.log('✅ Documentation sync completed successfully!');

  } catch (error) {
    console.error('❌ Error syncing documentation:', error.message);
    process.exit(1);
  }
}

/**
 * Sync blog posts from Supabase (if you want to use Supabase for blog too)
 */
async function syncBlogPosts() {
  console.log('🔄 Syncing blog posts from Supabase...');

  try {
    // This would be similar to syncDocumentation but for blog posts
    // You can implement this if you want to manage blog posts through Supabase too
    
    console.log('📝 Blog sync not implemented yet');
    
  } catch (error) {
    console.error('❌ Error syncing blog posts:', error.message);
  }
}

/**
 * Update sidebars.ts with dynamic categories
 */
async function updateSidebars() {
  console.log('🔄 Updating sidebars configuration...');

  try {
    // Fetch categories
    const { data: categories, error } = await supabase
      .from('doc_categories')
      .select('*')
      .order('order_index', { ascending: true });

    if (error) {
      throw error;
    }

    // Generate sidebar configuration
    const sidebarConfig = {
      docs: [
        'intro',
        ...categories.map(cat => ({
          type: 'category',
          label: cat.name,
          items: [
            {
              type: 'autogenerated',
              dirName: cat.slug,
            },
          ],
        })),
      ],
    };

    const sidebarContent = `// This file is auto-generated by sync-docs.js
// Do not edit manually

import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = ${JSON.stringify(sidebarConfig, null, 2)};

export default sidebars;
`;

    fs.writeFileSync(path.join(__dirname, '../sidebars.ts'), sidebarContent);
    console.log('✅ Sidebars configuration updated');

  } catch (error) {
    console.error('❌ Error updating sidebars:', error.message);
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 Starting documentation sync...');
  
  await syncDocumentation();
  await updateSidebars();
  
  console.log('🎉 All done! Your documentation is now synced with Supabase.');
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  syncDocumentation,
  syncBlogPosts,
  updateSidebars,
};
