import mongoose, {
  Schema,
  Document,
} from "mongoose";

import bcrypt from "bcryptjs";

export interface IUser
  extends Document {
  username: string;
  email: string;
  password?: string;
  googleId?: string;
  sessionsValidFrom?: Date;
}

const userSchema =
  new Schema<IUser>(
    {
      username: {
        type: String,
        required: true,
      },

      email: {
        type: String,
        required: true,
        unique: true,
      },

      password: {
        type: String,
      },

      googleId: {
        type: String,
      },

      // tokens issued before this moment are rejected
      sessionsValidFrom: {
        type: Date,
      },
    },
    {
      timestamps: true,
      toJSON: {
        // never send the hash to a client
        transform: (_doc, ret) => {
          delete ret.password;
          delete ret.sessionsValidFrom;
          return ret;
        },
      },
    }
  );

userSchema.pre(
  "save",
  async function () {
    if (!this.password) return;
    if (!this.isModified("password"))
      return;

    this.password =
      await bcrypt.hash(
        this.password,
        10
      );
  }
);


export const User =
  mongoose.model<IUser>(
    "User",
    userSchema
  );

// Emails differ only by case for the same person. The exact match comes
// first: it uses the index, and older accounts may differ by case alone.
export const findUserByEmail = async (email: string) =>
  (await User.findOne({ email })) ??
  User.findOne({ email }).collation({
    locale: "en",
    strength: 2,
  });
