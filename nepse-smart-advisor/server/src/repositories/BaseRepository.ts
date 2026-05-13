import { Model, Document, FilterQuery, UpdateQuery } from 'mongoose';

/**
 * Base Repository class providing common CRUD operations
 */
export abstract class BaseRepository<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  /**
   * Find all documents
   */
  async findAll(filter: FilterQuery<T> = {}): Promise<T[]> {
    return this.model.find(filter).lean() as unknown as T[];
  }

  /**
   * Find one document by filter
   */
  async findOne(filter: FilterQuery<T>): Promise<T | null> {
    return this.model.findOne(filter).lean() as unknown as T | null;
  }

  /**
   * Find document by ID
   */
  async findById(id: string): Promise<T | null> {
    return this.model.findById(id).lean() as unknown as T | null;
  }

  /**
   * Create a new document
   */
  async create(data: Partial<T>): Promise<T> {
    const document = new this.model(data);
    return document.save();
  }

  /**
   * Update a document
   */
  async update(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options = { new: true }
  ): Promise<T | null> {
    return this.model.findOneAndUpdate(filter, update, options).lean() as unknown as T | null;
  }

  /**
   * Update document by ID
   */
  async updateById(id: string, update: UpdateQuery<T>): Promise<T | null> {
    return this.model.findByIdAndUpdate(id, update, { new: true }).lean() as unknown as T | null;
  }

  /**
   * Delete a document
   */
  async delete(filter: FilterQuery<T>): Promise<boolean> {
    const result = await this.model.deleteOne(filter);
    return result.deletedCount > 0;
  }

  /**
   * Delete document by ID
   */
  async deleteById(id: string): Promise<boolean> {
    const result = await this.model.findByIdAndDelete(id);
    return result !== null;
  }

  /**
   * Count documents
   */
  async count(filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(filter);
  }

  /**
   * Paginated find
   */
  async findWithPagination(
    filter: FilterQuery<T>,
    page: number = 1,
    limit: number = 10,
    sort: any = {}
  ): Promise<{ data: T[]; total: number; page: number; pages: number }> {
    const skip = (page - 1) * limit;
    const data = await this.model
      .find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean() as unknown as T[];
    const total = await this.count(filter);
    const pages = Math.ceil(total / limit);

    return { data, total, page, pages };
  }

  /**
   * Bulk insert
   */
  async insertMany(documents: Partial<T>[]): Promise<T[]> {
    return this.model.insertMany(documents) as unknown as T[];
  }

  /**
   * Bulk update
   */
  async updateMany(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>
  ): Promise<number> {
    const result = await this.model.updateMany(filter, update);
    return result.modifiedCount;
  }

  /**
   * Bulk delete
   */
  async deleteMany(filter: FilterQuery<T>): Promise<number> {
    const result = await this.model.deleteMany(filter);
    return result.deletedCount;
  }
}
