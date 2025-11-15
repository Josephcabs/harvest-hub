import { createClient } from "./supabase/server";
import { supabase } from "@/lib/supabase/client";
import type { Listing, ListingStatus } from "@/lib/supabase/types";
import { CreateListingInput, UpdateListingInput } from "@/types/listing";

export interface ListListingsFilters {
  status?: ListingStatus;
  category?: string;
  zipcode?: string;
}

export async function listListings(filters: ListListingsFilters): Promise<Listing[]> {
  const supabase = await createClient();
  let query = supabase.from('listings').select('*');

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  if (filters.category) {
    query = query.eq('category', filters.category);
  }

  if (filters.zipcode) {
    query = query.eq('zipcode', filters.zipcode);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch listings: ${error.message}`);
  }

  if (!data) {
    throw new Error("Query succeeded but no data returned from Supabase.");
  }

  return data as Listing[];
}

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
    .from("listings.posts.pictures")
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
  if (!input.category) missingFields.push("category is required");
  if (!input.posted_by_id) missingFields.push("posted_by_id is required");

  if (missingFields.length > 0) throw new Error(missingFields.join(", "));
  
  let imageUrl = input.image_url;
  
  if (input.image && !imageUrl) {
    imageUrl = await uploadListingImage(input.image);
  }
  
  const { data, error } = await supabase
    .from("listings")
    .insert({
      posted_by_id: input.posted_by_id!,
      title: input.title!,
      quantity: input.quantity ?? null,
      category: input.category!,
      description: input.description ?? null,
      image_url: imageUrl ?? null,
      zipcode: input.zipcode ?? null,
      instructions: input.instructions ?? null,
      status: "available" as ListingStatus,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create listing: ${error.message}`);
  if (!data) throw new Error("Listing created but no data returned from Supabase.");

  return data as Listing;
}

export async function deleteListing(id: string) {
  const { data, error } = await supabase
    .from("listings")
    .delete()
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(`Failed to delete listing: ${error.message}`);

  return data as Listing | null;
}

export async function updateListing(input: UpdateListingInput) {
  const { id, ...rest } = input;
  
  const updateData = {
    ...Object.fromEntries(
      Object.entries(rest).filter(([_, value]) => value !== undefined)
    ),
  };

  const { data, error } = await supabase
    .from("listings")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update listing: ${error.message}`);
  if (!data) throw new Error("Listing updated but no data returned from Supabase.");

  return data as Listing;
}