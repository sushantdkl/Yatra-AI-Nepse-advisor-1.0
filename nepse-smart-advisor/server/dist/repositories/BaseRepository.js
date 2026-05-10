"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseRepository = void 0;
/**
 * Base Repository class providing common CRUD operations
 */
class BaseRepository {
    constructor(model) {
        this.model = model;
    }
    /**
     * Find all documents
     */
    async findAll(filter = {}) {
        return this.model.find(filter).lean();
    }
    /**
     * Find one document by filter
     */
    async findOne(filter) {
        return this.model.findOne(filter).lean();
    }
    /**
     * Find document by ID
     */
    async findById(id) {
        return this.model.findById(id).lean();
    }
    /**
     * Create a new document
     */
    async create(data) {
        const document = new this.model(data);
        return document.save();
    }
    /**
     * Update a document
     */
    async update(filter, update, options = { new: true }) {
        return this.model.findOneAndUpdate(filter, update, options).lean();
    }
    /**
     * Update document by ID
     */
    async updateById(id, update) {
        return this.model.findByIdAndUpdate(id, update, { new: true }).lean();
    }
    /**
     * Delete a document
     */
    async delete(filter) {
        const result = await this.model.deleteOne(filter);
        return result.deletedCount > 0;
    }
    /**
     * Delete document by ID
     */
    async deleteById(id) {
        const result = await this.model.findByIdAndDelete(id);
        return result !== null;
    }
    /**
     * Count documents
     */
    async count(filter = {}) {
        return this.model.countDocuments(filter);
    }
    /**
     * Paginated find
     */
    async findWithPagination(filter, page = 1, limit = 10, sort = {}) {
        const skip = (page - 1) * limit;
        const data = await this.model
            .find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .lean();
        const total = await this.count(filter);
        const pages = Math.ceil(total / limit);
        return { data, total, page, pages };
    }
    /**
     * Bulk insert
     */
    async insertMany(documents) {
        return this.model.insertMany(documents);
    }
    /**
     * Bulk update
     */
    async updateMany(filter, update) {
        const result = await this.model.updateMany(filter, update);
        return result.modifiedCount;
    }
    /**
     * Bulk delete
     */
    async deleteMany(filter) {
        const result = await this.model.deleteMany(filter);
        return result.deletedCount;
    }
}
exports.BaseRepository = BaseRepository;
