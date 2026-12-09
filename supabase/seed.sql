-- Fictional sample roles only. These are not real employers or openings.
insert into public.internships
  (title, company, location, mode, eligible_years, required_skills, deadline, category, description, source_url, is_fictional)
values
  ('Frontend Engineering Intern', 'Fictional: Orbit Lab', 'Remote', 'Remote', '{1,2,3,4}', '{HTML,CSS,JavaScript,React}', current_date + 21, 'Web Development', 'Build accessible interfaces for a fictional product team.', null, true),
  ('AI Research Intern', 'Fictional: Nova Studio', 'Bengaluru', 'Hybrid', '{2,3,4}', '{Python,Machine Learning,Statistics}', current_date + 28, 'Artificial Intelligence', 'Explore evaluation methods for fictional language tools.', null, true),
  ('Data Analyst Intern', 'Fictional: Blue Fern', 'Delhi', 'On-site', '{1,2,3,4}', '{Python,SQL,Data Visualization}', current_date + 18, 'Data Science', 'Turn fictional product datasets into useful insights.', null, true),
  ('Security Operations Intern', 'Fictional: Atlas Works', 'Remote', 'Remote', '{2,3,4}', '{Linux,Networking,Python}', current_date + 25, 'Cybersecurity', 'Support defensive security research in a simulated lab.', null, true),
  ('UX Research Intern', 'Fictional: Pixel Grove', 'Mumbai', 'Hybrid', '{1,2,3,4}', '{Figma,Research,Prototyping}', current_date + 32, 'UI/UX Design', 'Help test and improve fictional early-stage product concepts.', null, true),
  ('Content Strategy Intern', 'Fictional: Cedar Peak', 'Remote', 'Remote', '{1,2,3}', '{SEO,Writing,Analytics}', current_date + 16, 'Digital Marketing', 'Plan sample content experiments for a fictional brand.', null, true),
  ('Mobile App Intern', 'Fictional: Kiteworks', 'Pune', 'Hybrid', '{2,3,4}', '{JavaScript,React Native,Git}', current_date + 30, 'App Development', 'Prototype mobile experiences for a fictional community app.', null, true),
  ('Cloud Platform Intern', 'Fictional: Cloudberry Systems', 'Hyderabad', 'On-site', '{2,3,4}', '{Linux,Git,Networking}', current_date + 24, 'Cloud Computing', 'Learn deployment basics in a sandbox cloud environment.', null, true),
  ('Design Systems Intern', 'Fictional: Orbit Lab', 'Remote', 'Remote', '{1,2,3,4}', '{Figma,HTML,CSS}', current_date + 19, 'UI/UX Design', 'Document reusable components for a fictional design system.', null, true),
  ('Machine Learning Intern', 'Fictional: Nova Studio', 'Chennai', 'Hybrid', '{3,4}', '{Python,Machine Learning,SQL}', current_date + 34, 'Artificial Intelligence', 'Build reproducible experiments using synthetic datasets.', null, true),
  ('Data Visualization Intern', 'Fictional: Blue Fern', 'Remote', 'Remote', '{1,2,3,4}', '{SQL,Data Visualization,JavaScript}', current_date + 22, 'Data Science', 'Create clear dashboards for fictional operational metrics.', null, true),
  ('Application Security Intern', 'Fictional: Atlas Works', 'Delhi', 'Hybrid', '{2,3,4}', '{Linux,Networking,Security Testing}', current_date + 27, 'Cybersecurity', 'Practice secure code review in intentionally safe exercises.', null, true),
  ('Product Design Intern', 'Fictional: Pixel Grove', 'Bengaluru', 'On-site', '{1,2,3,4}', '{Figma,Research,Prototyping}', current_date + 20, 'UI/UX Design', 'Design flows for a fictional student productivity tool.', null, true),
  ('Growth Marketing Intern', 'Fictional: Cedar Peak', 'Mumbai', 'Hybrid', '{1,2,3}', '{SEO,Analytics,Writing}', current_date + 29, 'Digital Marketing', 'Analyze mock campaign data and propose small experiments.', null, true),
  ('React Native Intern', 'Fictional: Kiteworks', 'Remote', 'Remote', '{2,3,4}', '{JavaScript,React Native,APIs}', current_date + 23, 'App Development', 'Build UI prototypes against a fictional local API.', null, true),
  ('DevOps Foundations Intern', 'Fictional: Cloudberry Systems', 'Pune', 'Hybrid', '{2,3,4}', '{Linux,Git,Cloud Computing}', current_date + 31, 'Cloud Computing', 'Automate repeatable builds in a temporary training environment.', null, true),
  ('Web Accessibility Intern', 'Fictional: Orbit Lab', 'Delhi', 'Hybrid', '{1,2,3,4}', '{HTML,CSS,Accessibility,JavaScript}', current_date + 26, 'Web Development', 'Audit fictional pages and prototype accessible improvements.', null, true),
  ('AI Product Intern', 'Fictional: Nova Studio', 'Remote', 'Remote', '{2,3,4}', '{Python,Research,Machine Learning}', current_date + 17, 'Artificial Intelligence', 'Study responsible product patterns with synthetic examples.', null, true),
  ('Business Intelligence Intern', 'Fictional: Blue Fern', 'Hyderabad', 'On-site', '{2,3,4}', '{SQL,Python,Data Visualization}', current_date + 33, 'Data Science', 'Prepare sample reports from a fictional analytics warehouse.', null, true),
  ('Threat Intelligence Intern', 'Fictional: Atlas Works', 'Remote', 'Remote', '{2,3,4}', '{Networking,Research,Linux}', current_date + 15, 'Cybersecurity', 'Summarize public training scenarios for a defensive team.', null, true),
  ('Interaction Design Intern', 'Fictional: Pixel Grove', 'Chennai', 'Hybrid', '{1,2,3,4}', '{Figma,Prototyping,Research}', current_date + 35, 'UI/UX Design', 'Explore interaction patterns for fictional learning tools.', null, true),
  ('Community Marketing Intern', 'Fictional: Cedar Peak', 'Bengaluru', 'Remote', '{1,2,3}', '{Writing,SEO,Community}', current_date + 14, 'Digital Marketing', 'Draft a sample community calendar for a fictional platform.', null, true),
  ('Android Development Intern', 'Fictional: Kiteworks', 'Mumbai', 'On-site', '{2,3,4}', '{Java,Kotlin,Git}', current_date + 36, 'App Development', 'Prototype a small Android feature in a learning repository.', null, true),
  ('Cloud Reliability Intern', 'Fictional: Cloudberry Systems', 'Remote', 'Remote', '{3,4}', '{Linux,Networking,Python}', current_date + 37, 'Cloud Computing', 'Explore monitoring patterns in a simulated cloud lab.', null, true),
  ('Full-Stack Product Intern', 'Fictional: Orbit Lab', 'Noida', 'Hybrid', '{2,3,4}', '{JavaScript,React,SQL,APIs}', current_date + 38, 'Web Development', 'Contribute to a fictional full-stack product prototype.', null, true)
on conflict (company, title) do update set
  location = excluded.location,
  mode = excluded.mode,
  eligible_years = excluded.eligible_years,
  required_skills = excluded.required_skills,
  deadline = excluded.deadline,
  category = excluded.category,
  description = excluded.description,
  is_fictional = true;
