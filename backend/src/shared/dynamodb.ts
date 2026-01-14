/**
 * DynamoDB utility functions
 */

import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
  QueryCommand,
  UpdateItemCommand,
  DeleteItemCommand,
  ScanCommand,
} from '@aws-sdk/client-dynamodb';
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb';
import { CONFIG } from './config';

const client = new DynamoDBClient({ region: CONFIG.AWS.REGION });

export class DynamoDBService {
  private tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  async getItem<T>(key: Record<string, any>): Promise<T | null> {
    const command = new GetItemCommand({
      TableName: this.tableName,
      Key: marshall(key),
    });

    const response = await client.send(command);
    return response.Item ? (unmarshall(response.Item) as T) : null;
  }

  async putItem<T>(item: T): Promise<void> {
    const command = new PutItemCommand({
      TableName: this.tableName,
      Item: marshall(item, { removeUndefinedValues: true }),
    });

    await client.send(command);
  }

  async updateItem(
    key: Record<string, any>,
    updates: Record<string, any>
  ): Promise<void> {
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    Object.entries(updates).forEach(([field, value], index) => {
      const nameKey = `#field${index}`;
      const valueKey = `:value${index}`;
      updateExpressions.push(`${nameKey} = ${valueKey}`);
      expressionAttributeNames[nameKey] = field;
      expressionAttributeValues[valueKey] = value;
    });

    const command = new UpdateItemCommand({
      TableName: this.tableName,
      Key: marshall(key),
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: marshall(expressionAttributeValues),
    });

    await client.send(command);
  }

  async query<T>(
    keyConditionExpression: string,
    expressionAttributeValues: Record<string, any>,
    expressionAttributeNames?: Record<string, string>
  ): Promise<T[]> {
    const command = new QueryCommand({
      TableName: this.tableName,
      KeyConditionExpression: keyConditionExpression,
      ExpressionAttributeValues: marshall(expressionAttributeValues),
      ExpressionAttributeNames: expressionAttributeNames,
    });

    const response = await client.send(command);
    return response.Items?.map((item) => unmarshall(item) as T) || [];
  }

  async scan<T>(): Promise<T[]> {
    const command = new ScanCommand({
      TableName: this.tableName,
    });

    const response = await client.send(command);
    return response.Items?.map((item) => unmarshall(item) as T) || [];
  }

  async deleteItem(key: Record<string, any>): Promise<void> {
    const command = new DeleteItemCommand({
      TableName: this.tableName,
      Key: marshall(key),
    });

    await client.send(command);
  }
}
