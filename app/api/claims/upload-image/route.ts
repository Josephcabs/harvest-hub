import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getImageCategoryPrediction } from '@/lib/aiImageChecker';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            const value = req.cookies.get(name)?.value;
            return value;
          },
          set() {
            // Route handlers do not mutate cookies in this handler.
          },
          remove() {
            // Route handlers do not mutate cookies in this handler.
          },
        },
        global: {
          headers: authHeader ? {
            Authorization: authHeader,
          } : {},
        },
      }
    );
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const claimId = formData.get('claimId');
    const listingId = formData.get('listingId');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'Missing image file in form data.' },
        { status: 400 }
      );
    }

    if (typeof claimId !== 'string' || !claimId.trim()) {
      return NextResponse.json(
        { error: 'claimId is required.' },
        { status: 400 }
      );
    }

    if (typeof listingId !== 'string' || !listingId.trim()) {
      return NextResponse.json(
        { error: 'listingId is required.' },
        { status: 400 }
      );
    }

    // Verify the claim belongs to the user
    const { data: claim, error: claimError } = await supabase
      .from('claims')
      .select('*')
      .eq('id', claimId)
      .eq('claimer_id', user.id)
      .eq('listing_id', listingId)
      .single();

    if (claimError || !claim) {
      return NextResponse.json(
        { error: 'Claim not found or unauthorized.' },
        { status: 404 }
      );
    }

    // Get the listing category for AI validation
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('category')
      .eq('id', listingId)
      .single();

    if (listingError || !listing) {
      return NextResponse.json(
        { error: 'Listing not found.' },
        { status: 404 }
      );
    }

    // Convert file to buffer for AI check
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Check image with AI
    const aiResult = await getImageCategoryPrediction(
      buffer,
      listing.category
    );

    // If AI flags the image, return the result but don't block upload
    // The frontend can decide how to handle flagged images
    if (aiResult.flag === 'category_mismatch') {
      return NextResponse.json(
        {
          error: 'Image does not match the listing category.',
          aiResult,
        },
        { status: 400 }
      );
    }

    // Upload image to Supabase Storage
    // Handle camera uploads which may not have a file name
    let fileExt = 'jpg'; // default
    if (file instanceof File && file.name) {
      const ext = file.name.split('.').pop();
      if (ext) fileExt = ext;
    } else if (file.type) {
      // Try to infer from MIME type
      if (file.type.includes('png')) fileExt = 'png';
      else if (file.type.includes('webp')) fileExt = 'webp';
      else if (file.type.includes('gif')) fileExt = 'gif';
    }
    
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `claims/${claimId}/${fileName}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('claims.images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'image/jpeg',
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json(
        { error: `Failed to upload image: ${uploadError.message}` },
        { status: 500 }
      );
    }

    if (!uploadData) {
      return NextResponse.json(
        { error: 'Upload succeeded but no data returned.' },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('claims.images')
      .getPublicUrl(uploadData.path);

    // Update claim with image URL and AI results
    const { error: updateError } = await supabase
      .from('claims')
      .update({
        image_url: publicUrl,
        ai_label: aiResult.ai_label,
        ai_confidence: aiResult.ai_confidence,
        ai_similarity: aiResult.similarity,
        ai_flag: aiResult.flag,
      })
      .eq('id', claimId)
      .eq('claimer_id', user.id);

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json(
        { error: `Failed to update claim: ${updateError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      imageUrl: publicUrl,
      aiResult,
    });
  } catch (error) {
    console.error('Error uploading claim image:', error);
    return NextResponse.json(
      { error: 'Failed to upload and validate image.' },
      { status: 500 }
    );
  }
}

