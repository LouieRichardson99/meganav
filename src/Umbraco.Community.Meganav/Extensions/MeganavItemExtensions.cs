using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Core.Web;
using Umbraco.Community.Meganav.Models;
using static Umbraco.Cms.Core.Constants;

namespace Umbraco.Community.Meganav.Extensions;

public static class MeganavItemExtensions
{
    extension(MeganavItem item)
    {
        public IPublishedContent? Content()
        {
            if (item.Udi == null)
            {
                return null;
            }

            var umbracoContextAccessor = StaticServiceProvider.Instance.GetRequiredService<IUmbracoContextAccessor>();

            if (umbracoContextAccessor.TryGetUmbracoContext(out var umbracoContext) == false)
            {
                return null;
            }

            return item.Udi.EntityType == UdiEntityType.Media
                ? umbracoContext.Media?.GetById(item.Udi.Guid)
                : umbracoContext.Content?.GetById(item.Udi.Guid);
        }
    }
}
