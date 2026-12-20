import type { MetadataRoute } from 'next'
export default function robots(): MetadataRoute.Robots{return{rules:{userAgent:'*',disallow:'/admin/'},sitemap:'https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev/sitemap.xml'}}
