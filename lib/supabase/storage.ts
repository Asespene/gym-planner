import { File } from "expo-file-system";
import { Platform } from "react-native";
import { supabase } from "./client";

export const uploadProfileImage = async (userId: string, imageUri: string) => {
    try {
        let uploadBody: Blob | Uint8Array;
        let fileExtension = "jpg";
        let contentType = "image/jpeg";

        if (Platform.OS === "web") {
            const response = await fetch(imageUri);
            const blob = await response.blob();
            uploadBody = blob;
            if (blob.type && blob.type.startsWith("image/")) {
                contentType = blob.type;
                fileExtension = blob.type.split("/")[1] || "jpg";
            }
        } else {
            const rawExt = imageUri.split(".").pop()?.toLowerCase();
            fileExtension = rawExt && rawExt.length <= 5 ? rawExt : "jpg";
            contentType = `image/${fileExtension === "jpg" ? "jpeg" : fileExtension}`;
            const file = new File(imageUri);
            uploadBody = await file.bytes();
        }

        const fileName = `${userId}/profile.${fileExtension}`;

        const { error } = await supabase.storage
            .from("profiles")
            .upload(fileName, uploadBody, {
                contentType,
                upsert: true,
            });

        if (error) {
            throw error;
        }

        const { data: urlData } = supabase.storage
            .from("profiles")
            .getPublicUrl(fileName);

        return `${urlData.publicUrl}?t=${Date.now()}`;
    } catch (error) {
        console.error("Error in uploading profile image: ", error);
        throw error;
    }
};
