import plans from '../../_data/plans.json' with {type:'json'};

export default async function checkout(request) {
  const fail = status => new Response(null,{status});
  if (request.method !== 'POST') return fail(405);
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || process.env.BOOKS_ENABLED !== 'true') return fail(503);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  const data = await request.json().catch(() => null);
  if (!data || typeof data.months !== 'string' || !Object.hasOwn(plans,data.months)
      || !['me','gift'].includes(data.who) || !Array.isArray(data.genre)
      || data.genre.length > 6 || data.genre.some(g => typeof g !== 'string' || g.length > 40)
      || typeof data.notes !== 'string' || data.notes.length > 400
      || typeof (data.message ?? '') !== 'string' || data.message?.length > 300) return fail(400);
  const base = new URL(request.url).origin + '/subscriptions/';
  const params = new URLSearchParams({
    mode:'payment', success_url:base+'?returned', cancel_url:base,
    'shipping_address_collection[allowed_countries][0]':'GB',
    'line_items[0][quantity]':'1',
    'line_items[0][price_data][currency]':'gbp',
    'line_items[0][price_data][unit_amount]':String(plans[data.months]*100),
    'line_items[0][price_data][product_data][name]':data.months+' monthly paperbacks · UK delivery included'
  });
  for (const [name,value] of Object.entries({months:data.months,reader:data.who,
    genres:data.genre.join(', '),notes:data.notes,message:data.message})) {
    if (value) {
      params.set('metadata['+name+']',value);
      params.set('payment_intent_data[metadata]['+name+']',value);
    }
  }
  const result = await fetch('https://api.stripe.com/v1/checkout/sessions',{
    method:'POST',headers:{Authorization:'Bearer '+key},body:params
  });
  if (!result.ok) return fail(502);
  return Response.json({url:(await result.json()).url});
}
