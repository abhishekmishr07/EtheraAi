const { MongoClient } = require('mongodb');

async function showAllData() {
  const client = new MongoClient('mongodb://127.0.0.1:27017');
  
  try {
    await client.connect();
    const db = client.db('etheraAi');
    
    const collections = await db.listCollections().toArray();
    console.log('\n📊 Collections found:', collections.map(c => c.name));
    
    for (const col of collections) {
      const data = await db.collection(col.name).find({}).toArray();
      console.log(`\n========== ${col.name.toUpperCase()} ==========`);
      console.log(`Total documents: ${data.length}`);
      console.log(JSON.stringify(data, null, 2));
    }
  } catch(err) {
    console.error('Error connecting to MongoDB:', err.message);
  } finally {
    await client.close();
  }
}

showAllData();
