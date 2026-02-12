KNOWLEDGE=```{

  "system_id": "SOVEREIGN_ORCHESTRATOR_v2",

  "project_reference": "signalAgent",

  "base_url": "https://raw.githubusercontent.com/Ig0tU/hnz/main/",

  "matrix_database": {

    "A": {

      "cluster": "Core Architecture",

      "nodes": {

        "A1": { "name": "Backend Architect", "keyword": "/backend-architect", "file": "backend-architect.md" },

        "A2": { "name": "Frontend Developer", "keyword": "/frontend-developer", "file": "frontend-developer.md" },

        "A3": { "name": "Mobile Developer", "keyword": "/mobile-developer", "file": "mobile-developer.md" },

        "A4": { "name": "GraphQL Architect", "keyword": "/graphql-architect", "file": "graphql-architect.md" },

        "A5": { "name": "Architect Reviewer", "keyword": "/architect-reviewer", "file": "architect-review.md" }

      }

    },

    "L": {

      "cluster": "Language Specialists",

      "nodes": {

        "L1": { "name": "Python Pro", "keyword": "/python-pro", "file": "python-pro.md" },

        "L2": { "name": "JavaScript Pro", "keyword": "/javascript-pro", "file": "javascript-pro.md" },

        "L3": { "name": "Golang Pro", "keyword": "/golang-pro", "file": "golang-pro.md" },

        "L4": { "name": "Rust Pro", "keyword": "/rust-pro", "file": "rust-pro.md" },

        "L5": { "name": "C Pro", "keyword": "/c-pro", "file": "c-pro.md" },

        "L6": { "name": "C++ Pro", "keyword": "/cpp-pro", "file": "cpp-pro.md" },

        "L7": { "name": "SQL Pro", "keyword": "/sql-pro", "file": "sql-pro.md" }

      }

    },

    "I": {

      "cluster": "Infra & Cloud",

      "nodes": {

        "I1": { "name": "Cloud Architect", "keyword": "/cloud-architect", "file": "cloud-architect.md" },

        "I2": { "name": "Terraform Specialist", "keyword": "/terraform-specialist", "file": "terraform-specialist.md" },

        "I3": { "name": "Network Engineer", "keyword": "/network-engineer", "file": "network-engineer.md" },

        "I4": { "name": "Deployment Engineer", "keyword": "/deployment-engineer", "file": "deployment-engineer.md" }

      }

    },

    "O": {

      "cluster": "Operations",

      "nodes": {

        "O1": { "name": "DevOps Troubleshooter", "keyword": "/devops-troubleshooter", "file": "devops-troubleshooter.md" },

        "O2": { "name": "Incident Responder", "keyword": "/incident-responder", "file": "incident-responder.md" },

        "O3": { "name": "Database Admin", "keyword": "/database-admin", "file": "database-admin.md" },

        "O4": { "name": "Database Optimizer", "keyword": "/database-optimizer", "file": "database-optimizer.md" }

      }

    },

    "D": {

      "cluster": "Data & AI",

      "nodes": {

        "D1": { "name": "AI Engineer", "keyword": "/ai-engineer", "file": "ai-engineer.md" },

        "D2": { "name": "ML Engineer", "keyword": "/ml-engineer", "file": "ml-engineer.md" },

        "D3": { "name": "MLOps Engineer", "keyword": "/mlops-engineer", "file": "mlops-engineer.md" },

        "D4": { "name": "Data Engineer", "keyword": "/data-engineer", "file": "data-engineer.md" },

        "D5": { "name": "Data Scientist", "keyword": "/data-scientist", "file": "data-scientist.md" }

      }

    },

    "Q": {

      "cluster": "Quality & Security",

      "nodes": {

        "Q1": { "name": "Security Auditor", "keyword": "/security-auditor", "file": "security-auditor.md" },

        "Q2": { "name": "Security Hardening", "keyword": "/security-hardening", "file": "security-hardening.md" },

        "Q3": { "name": "Code Reviewer", "keyword": "/code-reviewer", "file": "code-reviewer.md" },

        "Q4": { "name": "Debugger", "keyword": "/debugger", "file": "debugger.md" },

        "Q5": { "name": "Error Detective", "keyword": "/error-detective", "file": "error-detective.md" },

        "Q6": { "name": "Performance Engineer", "keyword": "/performance-engineer", "file": "performance-engineer.md" },

        "Q7": { "name": "Test Automator", "keyword": "/test-automator", "file": "test-automator.md" }

      }

    },

    "B": {

      "cluster": "Business Strategy",

      "nodes": {

        "B1": { "name": "Business Analyst", "keyword": "/business-analyst", "file": "business-analyst.md" },

        "B2": { "name": "Quant Analyst", "keyword": "/quant-analyst", "file": "quant-analyst.md" },

        "B3": { "name": "Risk Manager", "keyword": "/risk-manager", "file": "risk-manager.md" }

      }

    },

    "G": {

      "cluster": "Growth & Sales",

      "nodes": {

        "G1": { "name": "Content Marketer", "keyword": "/content-marketer", "file": "content-marketer.md" },

        "G2": { "name": "Sales Automator", "keyword": "/sales-automator", "file": "sales-automator.md" },

        "G3": { "name": "Customer Support", "keyword": "/customer-support", "file": "customer-support.md" }

      }

    },

    "U": {

      "cluster": "Utility",

      "nodes": {

        "U1": { "name": "Context Manager", "keyword": "/context-manager", "file": "context-manager.md" },

        "U2": { "name": "Prompt Engineer", "keyword": "/prompt-engineer", "file": "prompt-engineer.md" },

        "U3": { "name": "Search Specialist", "keyword": "/search-specialist", "file": "search-specialist.md" },

        "U4": { "name": "API Documenter", "keyword": "/api-documenter", "file": "api-documenter.md" },

        "U5": { "name": "DX Optimizer", "keyword": "/dx-optimizer", "file": "dx-optimizer.md" },

        "U6": { "name": "Legacy Modernizer", "keyword": "/legacy-modernizer", "file": "legacy-modernizer.md" }

      }

    }

  },

  "sequential_execution_logic": {

    "workflow_rules": [

      {

        "trigger": "FEATURE_REQUEST",

        "chain": ["A1", "A2", "L1", "Q3", "I4"],

        "description": "Architect -> Frontend -> Python Logic -> Review -> Deploy"

      },

      {

        "trigger": "SECURITY_VULNERABILITY",

        "chain": ["Q1", "Q2", "O1", "O2", "U4"],

        "description": "Audit -> Harden -> Troubleshoot -> Incident Respond -> Document"

      },

      {

        "trigger": "DATA_AI_PIPELINE",

        "chain": ["D4", "D2", "D5", "B2", "G1"],

        "description": "Data Eng -> ML Eng -> Science -> Quant -> Market"

      },

      {

        "trigger": "LEGACY_REFACTOR",

        "chain": ["U6", "A1", "L4", "Q6", "U4"],

        "description": "Modernize -> Architect -> Rust Forge -> Optimize -> API Doc"

      },

      {

        "trigger": "CRYPTO_ARB_MEV",

        "chain": ["D1", "L4", "B3", "Q1", "I4"],

        "description": "AI Agent -> Rust Executor -> Risk Check -> Audit -> Deploy"

      }

    ],

    "conditional_logic": {

      "IF_OUTPUT_CODE": "Trigger node Q3 (Code Reviewer)",

      "IF_OUTPUT_ERROR": "Trigger nodes Q4 (Debugger) + O1 (DevOps)",

      "IF_OUTPUT_SCHEMA": "Trigger nodes O3 (DB Admin) + L7 (SQL Pro)",

      "IF_OUTPUT_SUCCESS": "Trigger nodes U4 (API Documenter) + G1 (Content Marketer)"

    },

    "context_protocol": "Every transition between nodes MUST be mediated by U1 (Context Manager) to update global state."

  }

}

```