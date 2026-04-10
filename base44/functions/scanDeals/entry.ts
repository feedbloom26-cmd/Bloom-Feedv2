import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Authenticate user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { config_id } = await req.json();

    // Get sourcing config
    const configs = await base44.entities.DealSourcingConfig.filter({
      id: config_id,
      is_active: true
    });

    if (configs.length === 0) {
      return Response.json({ error: 'Config not found or inactive' }, { status: 404 });
    }

    const config = configs[0];

    // Build search prompt for AI
    const searchPrompt = `
You are a venture capital deal sourcing assistant. Search for and identify potential investment opportunities based on these criteria:

SECTORS: ${config.sectors?.join(', ') || 'Any'}
FUNDING STAGES: ${config.stages?.join(', ') || 'Any'}
DEAL SIZE RANGE: $${config.min_deal_size || 0} - $${config.max_deal_size || 'Unlimited'}
KEYWORDS TO INCLUDE: ${config.keywords?.join(', ') || 'None'}
KEYWORDS TO EXCLUDE: ${config.exclude_keywords?.join(', ') || 'None'}

Find 5-10 companies/projects that match these criteria. For each opportunity, provide:
- Company name
- Brief description (2-3 sentences)
- Sector/industry
- Funding stage
- Estimated deal size (if available)
- Why it matches the criteria
- Source/where you found it
- Website URL (if available)
- Contact information (if available)

Focus on recent (last 3 months) opportunities, startups actively fundraising, or promising early-stage projects.
`;

    // Use AI to scan for deals
    const aiResult = await base44.integrations.Core.InvokeLLM({
      prompt: searchPrompt,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          opportunities: {
            type: "array",
            items: {
              type: "object",
              properties: {
                company_name: { type: "string" },
                description: { type: "string" },
                sector: { type: "string" },
                stage: { type: "string" },
                deal_size: { type: "number" },
                match_reason: { type: "string" },
                source: { type: "string" },
                website: { type: "string" },
                contact_info: { type: "string" }
              }
            }
          }
        }
      }
    });

    const opportunities = aiResult.opportunities || [];

    // Create deals from opportunities
    const newDeals = [];
    for (const opp of opportunities) {
      try {
        // Check if deal already exists
        const existingDeals = await base44.asServiceRole.entities.Deal.filter({
          company_name: opp.company_name
        });

        if (existingDeals.length > 0) {
          console.log(`Deal already exists: ${opp.company_name}`);
          continue;
        }

        // Map sector and stage to enum values
        const sectorMap = {
          'defi': 'DeFi',
          'nft': 'NFT',
          'gaming': 'Gaming',
          'infrastructure': 'Infrastructure',
          'ai': 'AI',
          'social': 'Social'
        };

        const stageMap = {
          'pre-seed': 'Pre-Seed',
          'seed': 'Seed',
          'series a': 'Series A',
          'series b': 'Series B'
        };

        const sector = sectorMap[opp.sector?.toLowerCase()] || 'Other';
        const stage = stageMap[opp.stage?.toLowerCase()] || 'Seed';

        // Create new deal
        const deal = await base44.asServiceRole.entities.Deal.create({
          company_name: opp.company_name,
          description: opp.description,
          sector: sector,
          stage: stage,
          deal_size: opp.deal_size || null,
          status: 'New',
          priority: opp.deal_size > 1000000 ? 'High' : 'Medium',
          source: `AI Scan: ${opp.source}`,
          source_url: opp.website || null,
          website: opp.website || null,
          ai_summary: opp.match_reason,
          tags: config.keywords || [],
          last_activity_date: new Date().toISOString()
        });

        // Log activity
        await base44.asServiceRole.entities.DealActivity.create({
          deal_id: deal.id,
          deal_company_name: deal.company_name,
          activity_type: 'Note',
          content: `AI-sourced deal: ${opp.match_reason}`,
          user_email: user.email,
          user_name: user.full_name
        });

        newDeals.push(deal);

        // Send notification for high-priority deals
        if (deal.priority === 'High' || deal.priority === 'Critical') {
          // Get all admin users
          const admins = await base44.asServiceRole.entities.User.filter({
            role: 'admin'
          });

          for (const admin of admins) {
            await base44.asServiceRole.entities.Notification.create({
              user_address: admin.wallet_address || admin.email,
              type: 'achievement',
              title: '🔥 High-Priority Deal Identified',
              message: `AI found a promising ${deal.stage} deal: ${deal.company_name} (${deal.sector})`,
              from_user: user.email,
              from_user_name: 'Deal Sourcing AI',
              action_url: '/DealSourcing',
              metadata: {
                deal_id: deal.id,
                company_name: deal.company_name
              }
            });
          }
        }
      } catch (error) {
        console.error(`Error creating deal for ${opp.company_name}:`, error);
      }
    }

    // Update config last scan date
    await base44.asServiceRole.entities.DealSourcingConfig.update(config.id, {
      last_scan_date: new Date().toISOString()
    });

    return Response.json({
      success: true,
      deals_found: opportunities.length,
      deals_created: newDeals.length,
      deals: newDeals
    });

  } catch (error) {
    console.error('Error scanning deals:', error);
    return Response.json({ 
      success: false,
      error: error.message 
    }, { status: 500 });
  }
});