import mongoose, { Document as MongooseDocument, Schema } from 'mongoose';

export interface IDocument extends MongooseDocument {
  userId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  lastVerified: Date;
}

const DocumentSchema: Schema = new Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    default: 'Untitled Note'
  },
  content: {
    type: String,
    default: ''
  },
  lastVerified: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model<IDocument>('Document', DocumentSchema);