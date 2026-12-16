// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-03-01',
  devtools: { enabled: false },

  modules: ['@nuxtjs/tailwindcss'],

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    // Private server-only keys (never exposed to browser)
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    adminSetupSecret: process.env.ADMIN_SETUP_SECRET || '',
    rsvpSessionSecret: process.env.RSVP_SESSION_SECRET || '',
    // Public keys exposed to client
    public: {
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      weddingTimezone: 'Asia/Manila'
    }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Mark & Desiree Wedding | May 11, 2027',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Mark & Desiree Wedding Invitation & RSVP — Tuesday, May 11, 2027. Together, Forever Begins.'
        },
        { name: 'theme-color', content: '#192F4F' },
        { property: 'og:title', content: 'Mark & Desiree Wedding' },
        { property: 'og:description', content: 'Together, Forever Begins. Save the Date — Tuesday, May 11, 2027.' },
        { property: 'og:type', content: 'website' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Dancing+Script:wght@400;500;600;700&family=Great+Vibes&family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap'
        }
      ]
    }
  },

  typescript: {
    strict: true,
    typeCheck: false
  }
})
