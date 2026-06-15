import { type Db, MongoClient } from "mongodb";

export type MongoConnection = {
  client: MongoClient;
  db: Db;
};

export async function connectToMongo(uri: string, dbName: string): Promise<MongoConnection> {
  const client = new MongoClient(uri);
  await client.connect();

  return {
    client,
    db: client.db(dbName)
  };
}

export async function closeMongoConnection(client: MongoClient): Promise<void> {
  await client.close();
}
