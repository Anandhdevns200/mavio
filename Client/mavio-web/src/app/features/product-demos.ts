interface ProductDemo {
  name: string;
  tagline: string;
  intro: string;
  features: string[];
  benefits: string[];
  url: string;
  dashboard: string;
  feature: string;
  featureAlt: string;
}

export const productDemos: Readonly<Partial<Record<string, ProductDemo>>> = {
  "flow": {
    "name": "MAVIO Flow",
    "tagline": "Simplify processes. Accelerate decisions.",
    "intro": "Build request forms, define who approves each step, and follow decisions from submission to completion.",
    "features": [
      "Configurable forms and approval stages",
      "Purchase, leave, expense and IT request templates",
      "Delegation, escalation and decision history",
      "In-app notifications, audit trail and CSV reports"
    ],
    "benefits": [
      "Give requesters a clear view of what is pending and who owns the next step.",
      "Capture decisions and revision notes in one place."
    ],
    "featureAlt": "MAVIO Flow workflow designer with form fields and approval roles",
    "url": "https://mavio-flow-lt0u.onrender.com",
    "dashboard": "/media/products/flow-dashboard.png",
    "feature": "/media/products/flow-feature.png"
  },
  "connect": {
    "name": "MAVIO Connect",
    "tagline": "Stronger connections. Smarter business.",
    "intro": "Track customers, contacts, leads and opportunities in a shared sales workspace with a visual pipeline.",
    "features": [
      "Customer segments, contacts and leads",
      "Interactive Kanban sales pipeline",
      "Follow-up scheduling and interaction history",
      "Weighted forecast, customer CSV import and sales export"
    ],
    "benefits": [
      "Keep customer context and the next follow-up together.",
      "See how changes to deal stages affect the revenue forecast."
    ],
    "featureAlt": "MAVIO Connect Kanban pipeline with opportunities arranged by sales stage",
    "url": "https://mavio-connect-tokz.onrender.com",
    "dashboard": "/media/products/connect-dashboard.png",
    "feature": "/media/products/connect-feature.png"
  }
};
