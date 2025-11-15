import { supabase } from "@/lib/supabase";
import type {
  Listing,
  ListingStatus,
  CreateListingInput,
  UpdateListingInput,
} from "@/types/listing";

export async function uploadListingImage(
  file: File | Blob | ArrayBuffer,
  fileName?: string
) {
  let fileExt: string | undefined;
  
  if (fileName) {
    fileExt = fileName.split(".").pop();
  } else {
    const isFile = typeof File !== "undefined" && file instanceof File;
    if (isFile) {
      fileExt = file.name.split(".").pop();
    }
  }
  
  if (!fileExt) {
    throw new Error("Please provide a fileName or use a File object with a name.");
  }
  
  const filePath = fileName || `${crypto.randomUUID()}.${fileExt}`;
  const fileBlob = file instanceof ArrayBuffer ? new Blob([file]) : file;

  const { data, error } = await supabase.storage
    .from("listings.posts.pictures") //storage bucket name HERE
    .upload(filePath, fileBlob, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw new Error(`Failed to upload image: ${error.message}`);
  if (!data) throw new Error("Upload succeeded but no data was returned from Supabase.");

  const { data: { publicUrl } } = supabase.storage
    .from("listings.posts.pictures")
    .getPublicUrl(data.path);

  return publicUrl;
}

export async function createListing(input: CreateListingInput & { image?: File | Blob | ArrayBuffer }) {
  const missingFields: string[] = [];
  
  if (!input.title) missingFields.push("title is required");
  if (input.quantity === undefined || input.quantity === null) missingFields.push("quantity is required");
  if (!input.zipcode) missingFields.push("zipcode is required");
  if (!input.category) missingFields.push("category is required");
  if (!input.instructions) missingFields.push("instructions is required");
  if (!input.image_url && !input.image) missingFields.push("image or image_url is required");

  if (missingFields.length > 0) throw new Error(missingFields.join(", "));
  
  let imageUrl = input.image_url;
  
  if (input.image && !imageUrl) {
    imageUrl = await uploadListingImage(input.image);
  }
  
  if (!imageUrl) throw new Error("Image URL is required");
  
  const now = new Date().toISOString();
  
  const { data, error } = await supabase
    .from("listing")
    .insert({
      posted_by: input.posted_by ?? "mock-user-id",
      title: input.title!,
      quantity: input.quantity!,
      category: input.category!,
      description: input.description ?? "",
      image_url: imageUrl, 
      claimed_by: null,
      zipcode: input.zipcode!,
      instructions: input.instructions!,
      status: "available" as ListingStatus,
      created_at: now,
      updated_at: now,
      claimed_at: null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create listing: ${error.message}`);
  if (!data) throw new Error("Listing created but no data returned from Supabase.");

  return data as Listing;
}

export async function deleteListing(_id: string) {
  const { data, error } = await supabase
    .from("listing")
    .delete()
    .eq("_id", _id)
    .select()
    .single();

  if (error) throw new Error(`Failed to delete listing: ${error.message}`);

  return data as Listing | null;
}

export async function updateListing(input: UpdateListingInput) {
  const { _id, ...rest } = input;
  
  const updateData = {
    ...Object.fromEntries(
      Object.entries(rest).filter(([_, value]) => value !== undefined)
    ),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("listing")
    .update(updateData)
    .eq("_id", _id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update listing: ${error.message}`);
  if (!data) throw new Error("Listing updated but no data returned from Supabase.");

  return data as Listing;
}
