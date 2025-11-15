import { NextResponse } from 'next/server';
import { getImageCategoryPrediction } from '@/lib/aiImageChecker';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const file = formData.get('file');
    const claimedCategory = formData.get('claimedCategory');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: 'Missing image file in form data.' },
        { status: 400 }
      );
    }

    if (typeof claimedCategory !== 'string' || !claimedCategory.trim()) {
      return NextResponse.json(
        { error: 'claimedCategory is required.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await getImageCategoryPrediction(
      buffer,
      claimedCategory.trim()
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error checking image:', error);
    return NextResponse.json(
      { error: 'Failed to analyze image.' },
      { status: 500 }
    );
  }
}
