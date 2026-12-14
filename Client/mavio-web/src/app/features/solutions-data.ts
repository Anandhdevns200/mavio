export interface Solution {
  id: string;
  name: string;
  challenge: string;
  capabilities: string[];
  benefit: string;
  stack: string;
  audience: string;
}

export const services: Solution[] = [
  { id: 'web', name: 'Custom Web Application Development', challenge: 'Spreadsheet-based work and disconnected tools make it hard to see who owns the next step.', capabilities: ['Business portals', 'Role-based dashboards', 'Accessible workflows'], benefit: 'Bring recurring work into one place with clear ownership and history.', stack: 'Angular, ASP.NET Core, PostgreSQL', audience: 'Professional services, retail and technology teams' },
  { id: 'mobile', name: 'Mobile Application Development', challenge: 'Field teams need to capture information and act while away from their desks.', capabilities: ['Mobile-first workflows', 'Device-friendly forms', 'Secure API access'], benefit: 'Reduce re-entry and give field teams access to current information.', stack: 'Responsive web, REST APIs, ASP.NET Core', audience: 'Logistics, manufacturing and distributed teams' },
  { id: 'api', name: 'API Development and Integration', challenge: 'Siloed systems leave teams copying the same data across applications.', capabilities: ['REST API design', 'Authentication and versioning', 'Third-party integrations'], benefit: 'Move data reliably between tools and track integration failures.', stack: 'ASP.NET Core, OpenAPI, PostgreSQL', audience: 'IT teams, logistics and professional services' },
  { id: 'automation', name: 'Business Process Automation', challenge: 'Manual approvals can stall when ownership and status are unclear.', capabilities: ['Approval routing', 'Notifications', 'Process history'], benefit: 'Make handoffs visible and reduce repetitive coordination.', stack: 'Angular, .NET, PostgreSQL', audience: 'Education, manufacturing and service operations' },
  { id: 'cloud', name: 'Cloud and DevOps Solutions', challenge: 'Inconsistent release steps can make deployment difficult to repeat.', capabilities: ['Container builds', 'CI pipelines', 'Deployment and recovery workflows'], benefit: 'Release software more predictably with reviewable build and rollout steps.', stack: 'Docker, GitHub Actions, managed hosting', audience: 'IT and startups, and teams modernizing existing systems' },
  { id: 'database', name: 'Database Development and Optimization', challenge: 'Inconsistent data models and slow queries make reports difficult to trust.', capabilities: ['Relational design', 'Migrations', 'Query and index review'], benefit: 'Improve the reliability and usefulness of operational data.', stack: 'PostgreSQL, Entity Framework Core, SQL', audience: 'Retail, distribution and manufacturing' },
  { id: 'ai', name: 'AI and Intelligent Automation', challenge: 'Teams spend time sorting unstructured information before they can act on it.', capabilities: ['Document triage', 'Workflow assistance', 'Human review controls'], benefit: 'Reduce routine review while retaining human oversight for consequential decisions.', stack: '.NET APIs, workflow integrations, selected AI providers', audience: 'Professional services, education and IT teams' },
  { id: 'support', name: 'Application Support and Maintenance', challenge: 'Software becomes harder to operate as dependencies age and defects accumulate.', capabilities: ['Issue triage', 'Dependency updates', 'Incremental modernization'], benefit: 'Keep useful applications maintainable as requirements change.', stack: 'Angular, .NET, PostgreSQL, Docker', audience: 'Any team operating a business application' }
];

export const products: Solution[] = [
  { id: 'inventory', name: 'MAVIO Inventory', challenge: 'Stock movements can become hard to reconcile across spreadsheets and locations.', capabilities: ['Stock movement history', 'Reorder alerts', 'Location-level inventory'], benefit: 'A clearer view of stock levels and inventory exceptions.', stack: 'Inventory concept', audience: 'Retailers, distributors and small manufacturers' },
  { id: 'flow', name: 'MAVIO Flow', challenge: 'Approval requests get buried in messages and lack a clear history.', capabilities: ['Request queues', 'Approval steps', 'Decision history'], benefit: 'See the owner and status of each request at a glance.', stack: 'Workflow concept', audience: 'Operations, education and service teams' },
  { id: 'connect', name: 'MAVIO Connect', challenge: 'Contact notes and follow-ups are easy to lose across separate tools.', capabilities: ['Contact records', 'Follow-up lists', 'Opportunity tracking'], benefit: 'Keep customer context and the next action together.', stack: 'Customer management concept', audience: 'Owner-led businesses and client service teams' }
];

export const industries = [
  { name: 'Manufacturing', challenge: 'Track materials, approvals and shop-floor handoffs.', service: 'automation' },
  { name: 'Logistics and Supply Chain', challenge: 'Connect shipment milestones and operational systems.', service: 'api' },
  { name: 'Retail and Distribution', challenge: 'Improve the visibility and reliability of stock data.', service: 'database' },
  { name: 'Education', challenge: 'Simplify requests and introduce clearer approval history.', service: 'automation' },
  { name: 'Professional Services', challenge: 'Keep client work and project status in one place.', service: 'web' },
  { name: 'IT and Startups', challenge: 'Build repeatable release and operational workflows.', service: 'cloud' }
];

export const processSteps = [
  { name: 'Discover', description: 'Identify users, current workflows, and the outcome to measure.' },
  { name: 'Design', description: 'Agree on workflows, interfaces, and technical boundaries.' },
  { name: 'Develop', description: 'Implement in stages and review working increments.' },
  { name: 'Deliver and support', description: 'Verify production readiness and plan ongoing maintenance.' }
];
