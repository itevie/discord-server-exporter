import axios from "axios";
import { createWriteStream } from "node:fs";

export async function wait(amount: number): Promise<void> {
  return new Promise((resolve, _) => {
    setTimeout(resolve, amount);
  });
}

export async function downloadToFile(url: string, path: string): Promise<void> {
  const response = await axios({
    method: "GET",
    url,
    responseType: "stream",
  });

  response.data.pipe(createWriteStream(path));

  return new Promise((resolve, reject) => {
    response.data.on("end", resolve);
    response.data.on("error", reject);
  });
}
