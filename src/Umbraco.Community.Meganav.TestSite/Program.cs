using System.Reflection;
using Umbraco.Community.Meganav.TestSite;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

// Each Umbraco version gets its own database and temp files (NuCache, Examine), as they can't be shared or downgraded
string umbracoVersion = typeof(Program).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().First(x => x.Key == "UmbracoVersion").Value!;

builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
{
    ["ConnectionStrings:umbracoDbDSN"] = $"Data Source=|DataDirectory|/Umbraco.v{umbracoVersion}.sqlite.db;Foreign Keys=True;Pooling=True",
    ["ConnectionStrings:umbracoDbDSN_ProviderName"] = "Microsoft.Data.Sqlite",
    ["Umbraco:CMS:Hosting:LocalTempStorageLocation"] = "EnvironmentTemp",
    ["Umbraco:CMS:Hosting:SiteName"] = $"Meganav.TestSite.v{umbracoVersion}",
});

#if DEBUG
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);
#endif

builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()
    .AddComposers()
    .Build();

WebApplication app = builder.Build();


await app.BootUmbracoAsync();


app.UseUmbraco()
    .WithMiddleware(u =>
    {
        u.UseBackOffice();
        u.UseWebsite();
    })
    .WithEndpoints(u =>
    {
        u.UseBackOfficeEndpoints();
        u.UseWebsiteEndpoints();
    });

app.MapMeganavDebug();
app.MapMeganavPreview();

await app.RunAsync();
